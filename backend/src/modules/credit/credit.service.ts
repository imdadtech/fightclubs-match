import type Stripe from "stripe";
import { prisma } from "../../db/prisma.js";
import { creditsEnabled } from "../feature/feature.flags.js";
import { OPPONENT_DETAIL_COST, findPack } from "./credit.packs.js";

export class InsufficientCreditsError extends Error {
  constructor() {
    super("insufficient_credits");
  }
}

const isUniqueViolation = (err: unknown) => typeof err === "object" && err !== null && "code" in err && err.code === "P2002";

export async function getBalance(clubId: string): Promise<number> {
  const club = await prisma.club.findUniqueOrThrow({ where: { id: clubId }, select: { credits: true } });
  return club.credits;
}

/** Crédits désactivés : tout est débloqué, sans rien débiter ni enregistrer. */
export const isOpponentUnlocked = async (clubId: string, fighterId: string) =>
  !creditsEnabled() || Boolean(await prisma.opponentUnlock.findUnique({ where: { clubId_fighterId: { clubId, fighterId } } }));

/** Parmi ces combattants, ceux que le club a débloqués. */
export async function unlockedFighterIds(clubId: string, fighterIds: string[]): Promise<Set<string>> {
  if (fighterIds.length === 0) return new Set();
  if (!creditsEnabled()) return new Set(fighterIds);
  const rows = await prisma.opponentUnlock.findMany({ where: { clubId, fighterId: { in: fighterIds } }, select: { fighterId: true } });
  return new Set(rows.map((r) => r.fighterId));
}

/**
 * Débloque la fiche d'un adversaire pour un club : 1 crédit, une seule fois (la fiche reste ensuite accessible).
 * Le débit est conditionnel (`credits >= coût`), donc le solde ne passe jamais sous zéro, même en cas de clics simultanés.
 * Lève `InsufficientCreditsError` si le solde est insuffisant.
 */
export async function unlockOpponent(clubId: string, fighterId: string): Promise<{ charged: boolean; balance: number }> {
  if (await isOpponentUnlocked(clubId, fighterId)) return { charged: false, balance: await getBalance(clubId) };
  try {
    await prisma.$transaction(async (tx) => {
      const { count } = await tx.club.updateMany({
        where: { id: clubId, credits: { gte: OPPONENT_DETAIL_COST } },
        data: { credits: { decrement: OPPONENT_DETAIL_COST } },
      });
      if (count === 0) throw new InsufficientCreditsError();
      await tx.opponentUnlock.create({ data: { clubId, fighterId } });
      await tx.creditTransaction.create({ data: { clubId, amount: -OPPONENT_DETAIL_COST, reason: "OPPONENT_DETAIL" } });
    });
  } catch (err) {
    // Un autre appel a débloqué la fiche entre-temps : la transaction est annulée, rien n'est débité deux fois.
    if (isUniqueViolation(err)) return { charged: false, balance: await getBalance(clubId) };
    throw err;
  }
  return { charged: true, balance: await getBalance(clubId) };
}

/**
 * Crédite le club d'un achat Stripe payé. Idempotent : `stripeSessionId` est unique, donc le retour du navigateur
 * et le webhook peuvent tous deux l'appeler sans créditer deux fois. Retourne le nombre de crédits ajoutés (0 si déjà fait).
 */
export async function fulfillPurchase(session: Stripe.Checkout.Session): Promise<number> {
  if (session.payment_status !== "paid") return 0;
  const clubId = session.metadata?.clubId;
  const pack = findPack(session.metadata?.packId ?? "");
  if (!clubId || !pack) return 0;
  try {
    await prisma.$transaction([
      prisma.creditTransaction.create({
        data: { clubId, amount: pack.credits, reason: "PURCHASE", stripeSessionId: session.id, paidCents: session.amount_total },
      }),
      prisma.club.update({ where: { id: clubId }, data: { credits: { increment: pack.credits } } }),
    ]);
  } catch (err) {
    if (isUniqueViolation(err)) return 0;
    throw err;
  }
  return pack.credits;
}
