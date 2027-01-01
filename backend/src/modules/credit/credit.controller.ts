import type { Request, Response } from "express";
import { t, toLocale } from "../../lib/i18n.js";
import { z } from "zod";
import { prisma } from "../../db/prisma.js";
import { creditsEnabled } from "../feature/feature.flags.js";
import { logger } from "../../lib/logger.js";
import { CREDIT_PACKS, OPPONENT_DETAIL_COST, findPack } from "./credit.packs.js";
import { checkoutSchema, confirmSchema } from "./credit.schemas.js";
import { fulfillPurchase, getBalance } from "./credit.service.js";
import { getStripe } from "./credit.stripe.js";

const frontendUrl = () => process.env.FRONTEND_URL ?? "http://localhost:5173";

/** Solde du club, lots en vente et prix des actions. */
export async function getCredits(req: Request, res: Response) {
  res.json({ balance: await getBalance(req.clubId!), packs: CREDIT_PACKS, costs: { opponentDetail: OPPONENT_DETAIL_COST } });
}

/** Historique des mouvements de crédits du club, du plus récent au plus ancien (100 derniers). */
export async function getHistory(req: Request, res: Response) {
  const rows = await prisma.creditTransaction.findMany({
    where: { clubId: req.clubId },
    orderBy: { createdAt: "desc" },
    take: 100,
    select: { id: true, amount: true, reason: true, paidCents: true, createdAt: true },
  });
  res.json(rows);
}

/** Crée une session Stripe Checkout pour un lot et renvoie l'URL de paiement. */
export async function createCheckout(req: Request, res: Response) {
  // La confirmation et le webhook restent ouverts : un paiement déjà engagé doit être crédité.
  if (!creditsEnabled()) return res.status(404).json({ error: "credits_disabled" });
  const parsed = checkoutSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "validation", issues: z.flattenError(parsed.error) });
  const pack = findPack(parsed.data.packId);
  if (!pack) return res.status(404).json({ error: "pack_not_found" });
  const stripe = getStripe();
  if (!stripe) return res.status(503).json({ error: "payments_unavailable" });

  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    client_reference_id: req.clubId,
    metadata: { clubId: req.clubId!, packId: pack.id },
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: "eur",
          unit_amount: pack.priceCents,
          product_data: { name: t(toLocale(req.get("X-Locale")), "{credits} crédits FightClubs Match", { credits: pack.credits }) },
        },
      },
    ],
    success_url: `${frontendUrl()}/credits/tarifs?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${frontendUrl()}/credits/tarifs?canceled=1`,
  });
  res.json({ url: session.url });
}

/** Au retour de Stripe : vérifie la session auprès de Stripe et crédite le club (idempotent, comme le webhook). */
export async function confirmCheckout(req: Request, res: Response) {
  const parsed = confirmSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "validation", issues: z.flattenError(parsed.error) });
  const stripe = getStripe();
  if (!stripe) return res.status(503).json({ error: "payments_unavailable" });

  const session = await stripe.checkout.sessions.retrieve(parsed.data.sessionId).catch(() => undefined);
  if (!session || session.metadata?.clubId !== req.clubId) return res.status(404).json({ error: "session_not_found" });
  if (session.payment_status !== "paid") return res.status(402).json({ error: "not_paid" });

  const added = await fulfillPurchase(session);
  res.json({ added, balance: await getBalance(req.clubId!) });
}

/** Webhook Stripe (corps brut, signature vérifiée) : filet de sécurité si le navigateur n'est pas revenu sur le site. */
export async function stripeWebhook(req: Request, res: Response) {
  const stripe = getStripe();
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!stripe || !secret) return res.status(503).json({ error: "payments_unavailable" });

  let event;
  try {
    event = stripe.webhooks.constructEvent(req.body, String(req.headers["stripe-signature"] ?? ""), secret);
  } catch {
    return res.status(400).json({ error: "invalid_signature" });
  }
  if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
    const added = await fulfillPurchase(event.data.object);
    logger.info("Achat de crédits", { sessionId: event.data.object.id, added });
  }
  res.json({ received: true });
}
