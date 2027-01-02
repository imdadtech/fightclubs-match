import type { Request, Response } from "express";
import { z } from "zod";
import { prisma } from "../../db/prisma.js";
import { selectionSchema } from "./lineup.schemas.js";
import { roster, saveSelection, syncParticipant, today } from "./lineup.service.js";

const notFound = (res: Response) => res.status(404).json({ error: "participation_not_found" });

export async function getRoster(req: Request, res: Response) {
  res.json(await roster(req.clubId!));
}

/** Interclubs à venir d'autres clubs auxquels le mien participe. */
export async function listInvitations(req: Request, res: Response) {
  const participations = await prisma.interclubClub.findMany({
    where: { clubId: req.clubId, interclub: { clubId: { not: req.clubId }, date: { gte: today() } } },
    include: { interclub: { include: { club: { select: { name: true } } } }, _count: { select: { boxers: true } } },
    orderBy: { interclub: { date: "asc" } },
    take: 50,
  });
  res.json(
    participations.map((p) => ({
      participantId: p.id,
      name: p.interclub.name,
      date: p.interclub.date.toISOString().slice(0, 10),
      organizer: p.interclub.club.name,
      boxerCount: p._count.boxers,
    })),
  );
}

/** Ma participation à un interclub (le mien ou celui d'un autre club). */
const findMine = (req: Request) =>
  prisma.interclubClub.findFirst({
    where: { id: String(req.params.participantId), clubId: req.clubId },
    include: { boxers: true, interclub: { include: { club: { select: { name: true } } } } },
  });

export async function getParticipation(req: Request, res: Response) {
  const p = await findMine(req);
  if (!p) return notFound(res);
  res.json({
    interclubId: p.interclubId,
    name: p.interclub.name,
    date: p.interclub.date.toISOString().slice(0, 10),
    organizer: p.interclub.club.name,
    own: p.interclub.clubId === req.clubId,
    open: p.interclub.date >= today(),
    fighterIds: p.boxers.flatMap((b) => (b.fighterId ? [b.fighterId] : [])),
    memberIds: p.boxers.flatMap((b) => (b.memberId ? [b.memberId] : [])),
  });
}

export async function updateParticipation(req: Request, res: Response) {
  const parsed = selectionSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "validation", issues: z.flattenError(parsed.error) });
  const p = await findMine(req);
  if (!p) return notFound(res);
  if (p.interclub.date < today()) return res.status(409).json({ error: "closed" });
  const selection = await saveSelection(req.clubId!, parsed.data);
  if (typeof selection === "string") return res.status(400).json({ error: selection });
  await prisma.$transaction(async (tx) => {
    await syncParticipant(tx, p.id, req.clubId!, selection);
    // La réponse à une annonce garde la même liste.
    await tx.interclubCallResponse.updateMany({ where: { participantId: p.id, clubId: req.clubId }, data: selection });
  });
  res.status(204).end();
}
