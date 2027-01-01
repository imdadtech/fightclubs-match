import type { Request, Response } from "express";
import { z } from "zod";
import type { Discipline } from "../../generated/prisma/enums.js";
import { prisma } from "../../db/prisma.js";
import { InsufficientCreditsError, isOpponentUnlocked, unlockOpponent } from "../credit/credit.service.js";
import { toFighterDto, withRelations } from "../fighter/fighter.dto.js";
import { compare, compareToSearch, sharedDiscipline, weightsNear } from "./compatibility.js";
import { detailQuerySchema, searchQuerySchema } from "./opponent.schemas.js";

const invalid = (res: Response, error: z.ZodError) =>
  res.status(400).json({ error: "validation", issues: z.flattenError(error) });

/** Combattants des autres clubs qui correspondent aux critères pour un de tes combattants. */
export async function searchOpponents(req: Request, res: Response) {
  const parsed = searchQuerySchema.safeParse(req.query);
  if (!parsed.success) return invalid(res, parsed.error);
  const q = parsed.data;

  const own = await prisma.fighter.findFirst({ where: { id: q.fighterId, clubId: req.clubId, deletedAt: null }, include: withRelations });
  if (!own) return res.status(404).json({ error: "fighter_not_found" });
  if (!q.disciplines.every((d) => own.records.some((r) => r.discipline === d))) {
    return res.status(400).json({ error: "discipline_not_practiced" });
  }

  const matches = (r: { discipline: Discipline; fights: number; wins: number; losses: number }) =>
    q.disciplines.includes(r.discipline) &&
    (q.maxFights === undefined || r.fights <= q.maxFights) &&
    (q.minWins === undefined || r.wins >= q.minWins) &&
    (q.maxLosses === undefined || r.losses <= q.maxLosses);
  // Disciplines recherchées, de celle où ton combattant a le plus combattu à celle où il a le moins combattu.
  const ownOrder = [...own.records].sort((a, b) => b.fights - a.fights).map((r) => r.discipline).filter((d) => q.disciplines.includes(d));

  const found = await prisma.fighter.findMany({
    where: {
      clubId: { not: req.clubId },
      deletedAt: null,
      weightClassesKg: { hasSome: weightsNear([q.weight], q.tolerance) },
      records: {
        some: {
          discipline: { in: q.disciplines },
          fights: { lte: q.maxFights },
          wins: { gte: q.minWins },
          losses: { lte: q.maxLosses },
        },
      },
      ...(q.month && { availableMonths: { has: q.month } }),
    },
    include: withRelations,
  });

  const results = found
    .map((f) => {
      // Discipline comparée : la première (dans l'ordre de ton combattant) où l'adversaire remplit les critères.
      const discipline = ownOrder.find((d) => f.records.some((r) => r.discipline === d && matches(r)));
      return { fighter: toFighterDto(f, discipline), ...compareToSearch(own, f, discipline, q) };
    })
    .sort((a, b) => Number(b.compatibility === "very") - Number(a.compatibility === "very") || a.gap - b.gap)
    .map(({ gap: _gap, ...r }) => r);

  res.json({ fighter: toFighterDto(own, ownOrder[0]), total: results.length, results });
}

/** Fiche d'un adversaire, comparée à un de tes combattants. Réservée aux fiches débloquées (voir `unlockOpponentDetail`). */
export async function getOpponent(req: Request, res: Response) {
  const parsed = detailQuerySchema.safeParse(req.query);
  if (!parsed.success) return invalid(res, parsed.error);

  const [own, opponent] = await Promise.all([
    prisma.fighter.findFirst({ where: { id: parsed.data.fighterId, clubId: req.clubId, deletedAt: null }, include: withRelations }),
    prisma.fighter.findFirst({ where: { id: String(req.params.id), clubId: { not: req.clubId }, deletedAt: null }, include: withRelations }),
  ]);
  if (!own || !opponent) return res.status(404).json({ error: "fighter_not_found" });
  if (!(await isOpponentUnlocked(req.clubId!, opponent.id))) return res.status(403).json({ error: "locked" });

  const discipline = sharedDiscipline(own, opponent);
  const { weight, tolerance } = parsed.data;
  const { gap: _gap, ...comparison } =
    weight !== undefined && tolerance !== undefined
      ? compareToSearch(own, opponent, discipline, { weight, tolerance })
      : compare(own, opponent, discipline);
  res.json({ fighter: toFighterDto(own, discipline), opponent: toFighterDto(opponent, discipline), ...comparison });
}

/** Débloque la fiche d'un adversaire : 1 crédit, une seule fois par adversaire. 402 si le solde est insuffisant. */
export async function unlockOpponentDetail(req: Request, res: Response) {
  const opponent = await prisma.fighter.findFirst({ where: { id: String(req.params.id), clubId: { not: req.clubId }, deletedAt: null } });
  if (!opponent) return res.status(404).json({ error: "fighter_not_found" });
  try {
    res.json(await unlockOpponent(req.clubId!, opponent.id));
  } catch (err) {
    if (err instanceof InsufficientCreditsError) return res.status(402).json({ error: "insufficient_credits" });
    throw err;
  }
}
