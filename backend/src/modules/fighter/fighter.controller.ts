import type { Request, Response } from "express";
import { z } from "zod";
import { prisma } from "../../db/prisma.js";
import { toFighterCreateData, toFighterDto, withRelations } from "./fighter.dto.js";
import { fighterInputSchema } from "./fighter.schemas.js";

/** Combattants du club connecté. */
export async function listOwnFighters(req: Request, res: Response) {
  const fighters = await prisma.fighter.findMany({
    where: { clubId: req.clubId, deletedAt: null },
    include: withRelations,
    orderBy: { firstName: "asc" },
  });
  res.json(fighters.map((f) => toFighterDto(f)));
}

/** Le club connecté ajoute lui-même un combattant. */
export async function createFighter(req: Request, res: Response) {
  const parsed = fighterInputSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "validation", issues: z.flattenError(parsed.error) });
    return;
  }
  const fighter = await prisma.fighter.create({
    data: { ...toFighterCreateData(parsed.data), clubId: req.clubId! },
    include: withRelations,
  });
  res.status(201).json(toFighterDto(fighter));
}

/** Fiche complète d'un combattant du club (toutes les informations saisies), pour la modifier. */
export async function getOwnFighter(req: Request, res: Response) {
  const fighter = await prisma.fighter.findFirst({ where: { id: String(req.params.id), clubId: req.clubId, deletedAt: null }, include: withRelations });
  if (!fighter) return res.status(404).json({ error: "fighter_not_found" });
  res.json({
    id: fighter.id,
    firstName: fighter.firstName,
    lastName: fighter.lastName,
    birthDate: fighter.birthDate.toISOString().slice(0, 10),
    sex: fighter.sex,
    weightClassesKg: [...fighter.weightClassesKg].sort((a, b) => a - b),
    heightCm: fighter.heightCm,
    boxingYears: fighter.boxingYears,
    records: fighter.records.map(({ discipline, fights, wins, koWins, tkoWins }) => ({ discipline, fights, wins, koWins, tkoWins })),
  });
}

/**
 * Le club modifie la fiche d'un de ses combattants. Les palmarès sont remplacés : disciplines retirées supprimées,
 * autres mises à jour. Les défaites sont conservées si combats et victoires n'ont pas changé (elles incluent les
 * résultats saisis après un combat, nuls compris), sinon recalculées (combats − victoires).
 */
export async function updateFighter(req: Request, res: Response) {
  const parsed = fighterInputSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "validation", issues: z.flattenError(parsed.error) });
  const id = String(req.params.id);
  const existing = await prisma.fighter.findFirst({ where: { id, clubId: req.clubId, deletedAt: null }, include: { records: true } });
  if (!existing) return res.status(404).json({ error: "fighter_not_found" });

  // Seuls les champs d'identité sont modifiables ici : mois de disponibilité et consentement restent inchangés.
  const { records: _records, availableMonths: _months, consentAt: _consent, ...editable } = toFighterCreateData(parsed.data);
  const input = parsed.data.records;
  const fighter = await prisma.$transaction(async (tx) => {
    await tx.fighterRecord.deleteMany({
      where: { fighterId: id, discipline: { notIn: input.map((r) => r.discipline) } },
    });
    for (const r of input) {
      const before = existing.records.find((x) => x.discipline === r.discipline);
      const losses = before && before.fights === r.fights && before.wins === r.wins ? before.losses : r.fights - r.wins;
      await tx.fighterRecord.upsert({
        where: { fighterId_discipline: { fighterId: id, discipline: r.discipline } },
        create: { fighterId: id, discipline: r.discipline, fights: r.fights, wins: r.wins, koWins: r.koWins, tkoWins: r.tkoWins, losses },
        update: { fights: r.fights, wins: r.wins, koWins: r.koWins, tkoWins: r.tkoWins, losses },
      });
    }
    return tx.fighter.update({ where: { id }, data: editable, include: withRelations });
  });
  res.json(toFighterDto(fighter));
}

/**
 * Le club supprime un de ses combattants. Sans combat accepté, la fiche est effacée (avec ses propositions). Avec un
 * combat accepté, elle est archivée (`deletedAt`) : invisible partout, mais le combat, son résultat et le palmarès
 * restent visibles chez l'autre club. Ses propositions encore en attente sont dans tous les cas supprimées.
 */
export async function deleteFighter(req: Request, res: Response) {
  const id = String(req.params.id);
  const fighter = await prisma.fighter.findFirst({ where: { id, clubId: req.clubId, deletedAt: null } });
  if (!fighter) return res.status(404).json({ error: "fighter_not_found" });
  const involved = { OR: [{ fromFighterId: id }, { toFighterId: id }] };
  const accepted = await prisma.proposal.count({ where: { status: "ACCEPTED", ...involved } });

  if (accepted === 0) {
    await prisma.fighter.delete({ where: { id } });
  } else {
    await prisma.$transaction([
      prisma.proposal.deleteMany({ where: { status: "PENDING", ...involved } }),
      prisma.fighter.update({ where: { id }, data: { deletedAt: new Date() } }),
    ]);
  }
  res.status(204).end();
}
