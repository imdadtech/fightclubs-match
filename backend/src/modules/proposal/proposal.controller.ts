import type { Request, Response } from "express";
import { z } from "zod";
import { prisma } from "../../db/prisma.js";
import type { Discipline } from "../../generated/prisma/enums.js";
import { t } from "../../lib/i18n.js";
import { notifyClub } from "../notification/push.js";
import { notifyAnswered, notifyConfirmed, notifyResult } from "./proposal.notifications.js";
import { isOpponentUnlocked, unlockedFighterIds } from "../credit/credit.service.js";
import { toFighterDto, withLockedClub, withRelations } from "../fighter/fighter.dto.js";
import { createProposalSchema, listProposalsQuerySchema, proposalResultSchema, resultClaimSchema } from "./proposal.schemas.js";

const fighterInclude = { include: withRelations } as const;
const proposalInclude = {
  fromFighter: fighterInclude,
  toFighter: fighterInclude,
  claims: { select: { clubId: true, status: true } },
  announcementResponse: { select: { announcementId: true } },
} as const;

type ProposalRow = NonNullable<Awaited<ReturnType<typeof findProposal>>>;
const findProposal = (id: string) => prisma.proposal.findUnique({ where: { id }, include: proposalInclude });

/**
 * Proposition née d'une réponse à une annonce, vue par le club qui l'a publiée : le club du combattant proposé
 * reste masqué (et ses coordonnées aussi) tant que ce combattant n'est pas débloqué avec des crédits.
 */
const hiddenFor = async (clubId: string, proposals: ProposalRow[]): Promise<Set<string>> => {
  const candidates = proposals.filter((p) => p.announcementResponse && p.toFighter.clubId === clubId);
  const unlocked = await unlockedFighterIds(clubId, candidates.map((p) => p.fromFighterId));
  return new Set(candidates.filter((p) => !unlocked.has(p.fromFighterId)).map((p) => p.id));
};

const toProposalDto = (p: ProposalRow, clubId: string, hidden = false) => ({
  id: p.id,
  status: p.status,
  sparring: p.sparring,
  weightClassKg: p.weightClassKg,
  desiredMonth: p.desiredMonth,
  createdAt: p.createdAt,
  respondedAt: p.respondedAt,
  result: p.winner && p.resultAt && p.resultDiscipline
    ? { winner: p.winner, discipline: p.resultDiscipline, recordedAt: p.resultAt }
    : null,
  // Réclamation ouverte contre le résultat : `mine` si elle vient de mon club, sinon de l'autre.
  claim: (() => {
    const open = p.claims.filter((c) => c.status === "OPEN");
    if (open.length === 0) return null;
    return { mine: open.some((c) => c.clubId === clubId), theirs: open.some((c) => c.clubId !== clubId) };
  })(),
  direction: p.toFighter.clubId === clubId ? ("received" as const) : ("sent" as const),
  // `clubLocked` : le club du combattant proposé est masqué ; `announcementId` mène à l'annonce, où l'on débloque.
  clubLocked: hidden,
  announcementId: hidden ? (p.announcementResponse?.announcementId ?? null) : null,
  from: hidden ? withLockedClub(toFighterDto(p.fromFighter)) : toFighterDto(p.fromFighter),
  to: toFighterDto(p.toFighter),
});

const isLocked = async (clubId: string, p: ProposalRow) => (await hiddenFor(clubId, [p])).has(p.id);
const dtoFor = async (clubId: string, p: ProposalRow) => toProposalDto(p, clubId, (await hiddenFor(clubId, [p])).has(p.id));

/** Charge une proposition à laquelle le club connecté participe (sinon 404, sans révéler son existence). */
async function loadFor(req: Request, res: Response) {
  const p = await findProposal(String(req.params.id));
  if (!p || (p.fromFighter.clubId !== req.clubId && p.toFighter.clubId !== req.clubId)) {
    res.status(404).json({ error: "proposal_not_found" });
    return undefined;
  }
  return p;
}

export async function createProposal(req: Request, res: Response) {
  const parsed = createProposalSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "validation", issues: z.flattenError(parsed.error) });
  const { fromFighterId, toFighterId, weightClassKg, desiredMonth, sparring } = parsed.data;

  const [from, to] = await Promise.all([
    prisma.fighter.findFirst({ where: { id: fromFighterId, clubId: req.clubId, deletedAt: null } }),
    prisma.fighter.findFirst({ where: { id: toFighterId, clubId: { not: req.clubId }, deletedAt: null } }),
  ]);
  if (!from || !to) return res.status(404).json({ error: "fighter_not_found" });

  const existing = await prisma.proposal.findFirst({
    where: { fromFighterId, toFighterId, sparring, status: { in: ["PENDING", "ACCEPTED"] } },
  });
  if (existing) return res.status(409).json({ error: "already_proposed" });

  const created = await prisma.proposal.create({
    data: { fromFighterId, toFighterId, weightClassKg, desiredMonth, sparring },
    include: proposalInclude,
  });
  // Sans attendre : l'envoi du push ne doit pas retarder la réponse.
  void notifyClub(
    to.clubId,
    (l) => ({
      title: sparring ? t(l, "Nouvelle proposition de sparring") : t(l, "Nouvelle proposition de combat"),
      body: t(l, "{first} contre {second}", { first: `${from.firstName} ${from.lastName}`, second: `${to.firstName} ${to.lastName}` }),
    }),
    { type: "proposal_received", proposalId: created.id, url: "/notifications" },
  );
  res.status(201).json(toProposalDto(created, req.clubId!));
}

/** `received` : propositions faites à mes combattants ; `sent` : celles que j'ai envoyées. */
export async function listProposals(req: Request, res: Response) {
  const parsed = listProposalsQuerySchema.safeParse(req.query);
  if (!parsed.success) return res.status(400).json({ error: "validation", issues: z.flattenError(parsed.error) });
  const side = parsed.data.box === "received" ? "toFighter" : "fromFighter";

  const proposals = await prisma.proposal.findMany({
    where: { [side]: { clubId: req.clubId } },
    include: proposalInclude,
    orderBy: { createdAt: "desc" },
  });
  const hidden = await hiddenFor(req.clubId!, proposals);
  res.json(proposals.map((p) => toProposalDto(p, req.clubId!, hidden.has(p.id))));
}

async function respond(req: Request, res: Response, status: "ACCEPTED" | "DECLINED") {
  const p = await loadFor(req, res);
  if (!p) return;
  if (p.toFighter.clubId !== req.clubId) return res.status(403).json({ error: "not_recipient" });
  if (p.status !== "PENDING") return res.status(409).json({ error: "already_answered" });

  const updated = await prisma.proposal.update({
    where: { id: p.id },
    data: { status, respondedAt: new Date() },
    include: proposalInclude,
  });
  notifyAnswered(updated, status === "ACCEPTED");
  res.json(toProposalDto(updated, req.clubId!, (await hiddenFor(req.clubId!, [updated])).has(updated.id)));
}

export const acceptProposal = (req: Request, res: Response) => respond(req, res, "ACCEPTED");
export const declineProposal = (req: Request, res: Response) => respond(req, res, "DECLINED");

/**
 * Coordonnées de l'autre club, seulement pour les deux clubs concernés : le club qui a proposé voit celles
 * du destinataire dès l'envoi ; le destinataire ne voit celles du proposeur qu'après avoir accepté.
 * Chaque canal n'est donné que si le club l'a accepté à l'inscription.
 */
export async function getContact(req: Request, res: Response) {
  const p = await loadFor(req, res);
  if (!p) return;
  const isSender = p.fromFighter.clubId === req.clubId;
  if (!isSender && p.status !== "ACCEPTED") return res.status(403).json({ error: "not_accepted" });
  if (await isLocked(req.clubId!, p)) return res.status(403).json({ error: "locked", announcementId: p.announcementResponse?.announcementId });

  const mine = p.fromFighter.clubId === req.clubId ? "from" : "to";
  const other = mine === "from" ? p.toFighter : p.fromFighter;
  const club = await prisma.club.findUniqueOrThrow({
    where: { id: other.clubId },
    include: { users: { select: { email: true }, orderBy: { createdAt: "asc" }, take: 1 } },
  });

  const phone = club.sharePhone ? club.contactPhone : null;
  res.json({
    proposal: toProposalDto(p, req.clubId!),
    club: { name: club.name, city: club.city, postalCode: club.postalCode },
    contact: {
      whatsapp: phone && club.phoneHasWhatsapp ? phone : null,
      email: club.shareEmail ? (club.users[0]?.email ?? null) : null,
      phone,
    },
    confirmation: {
      mine: Boolean(mine === "from" ? p.fromConfirmedAt : p.toConfirmedAt),
      theirs: Boolean(mine === "from" ? p.toConfirmedAt : p.fromConfirmedAt),
    },
  });
}

/** Le club déclare le combat confirmé ; il l'est vraiment quand les deux clubs l'ont fait. */
export async function confirmProposal(req: Request, res: Response) {
  const p = await loadFor(req, res);
  if (!p) return;
  if (p.status !== "ACCEPTED") return res.status(403).json({ error: "not_accepted" });
  // Un sparring ne se confirme pas.
  if (p.sparring) return res.status(409).json({ error: "sparring" });
  if (await isLocked(req.clubId!, p)) return res.status(403).json({ error: "locked", announcementId: p.announcementResponse?.announcementId });
  const field = p.fromFighter.clubId === req.clubId ? "fromConfirmedAt" : "toConfirmedAt";
  const other = field === "fromConfirmedAt" ? p.toConfirmedAt : p.fromConfirmedAt;
  await prisma.proposal.update({ where: { id: p.id }, data: { [field]: p[field] ?? new Date() } });
  // Seulement à la première confirmation de ce club : une confirmation répétée ne renvoie rien.
  if (!p[field]) void notifyConfirmed(p, req.clubId!, Boolean(other));
  return getContact(req, res);
}

type Outcome = "win" | "loss" | "draw";

/** Palmarès d'un combattant après un combat : combats +1, et victoire ou défaite (rien en cas de nul). */
const upsertArgs = (fighterId: string, discipline: Discipline, outcome: Outcome) => ({
  where: { fighterId_discipline: { fighterId, discipline } },
  create: { fighterId, discipline, fights: 1, wins: outcome === "win" ? 1 : 0, losses: outcome === "loss" ? 1 : 0 },
  update: {
    fights: { increment: 1 },
    ...(outcome === "win" && { wins: { increment: 1 } }),
    ...(outcome === "loss" && { losses: { increment: 1 } }),
  },
});

/**
 * Un des deux clubs saisit le résultat d'un combat accepté. Le palmarès des deux combattants est mis à jour
 * dans la même transaction (combats +1 ; victoire, défaite ou, en cas de nul, aucune des deux). Le résultat n'est saisi qu'une fois.
 */
export async function recordResult(req: Request, res: Response) {
  const parsed = proposalResultSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "validation", issues: z.flattenError(parsed.error) });
  const { winner, discipline } = parsed.data;

  const p = await loadFor(req, res);
  if (!p) return;
  if (p.status !== "ACCEPTED") return res.status(403).json({ error: "not_accepted" });
  if (p.sparring) return res.status(409).json({ error: "sparring" });
  if (!p.fromConfirmedAt || !p.toConfirmedAt) return res.status(403).json({ error: "not_confirmed" });
  if (p.resultAt) return res.status(409).json({ error: "result_already_recorded" });

  const outcomes: Record<"FROM" | "TO" | "DRAW", [Outcome, Outcome]> = {
    FROM: ["win", "loss"],
    TO: ["loss", "win"],
    DRAW: ["draw", "draw"],
  };
  const [fromOutcome, toOutcome] = outcomes[winner];

  const claimed = await prisma.$transaction(async (tx) => {
    // `resultAt: null` rend la saisie atomique : si les deux clubs envoient en même temps, un seul passe.
    const { count } = await tx.proposal.updateMany({
      where: { id: p.id, resultAt: null },
      data: { winner, resultDiscipline: discipline, resultAt: new Date() },
    });
    if (count === 0) return false;
    await Promise.all([
      tx.fighterRecord.upsert(upsertArgs(p.fromFighterId, discipline, fromOutcome)),
      tx.fighterRecord.upsert(upsertArgs(p.toFighterId, discipline, toOutcome)),
    ]);
    return true;
  });
  if (!claimed) return res.status(409).json({ error: "result_already_recorded" });

  void notifyResult(p, req.clubId!, winner);
  res.json(await dtoFor(req.clubId!, (await findProposal(p.id))!));
}

/** Un des deux clubs conteste le résultat saisi ; les admins de Fight enquêtent puis corrigent le palmarès. */
export async function claimResult(req: Request, res: Response) {
  const parsed = resultClaimSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "validation", issues: z.flattenError(parsed.error) });

  const p = await loadFor(req, res);
  if (!p) return;
  if (!p.resultAt) return res.status(409).json({ error: "no_result" });
  if (p.claims.some((c) => c.clubId === req.clubId && c.status === "OPEN"))
    return res.status(409).json({ error: "already_claimed" });

  await prisma.resultClaim.create({ data: { proposalId: p.id, clubId: req.clubId!, message: parsed.data.message } });
  res.status(201).json(await dtoFor(req.clubId!, (await findProposal(p.id))!));
}
