import type { Request, Response } from "express";
import { z } from "zod";
import { prisma } from "../../db/prisma.js";
// Mêmes coordonnées partagées que pour les annonces de combat.
import { clubContact } from "../announcement/announcement.service.js";
import { selectionSchema } from "../lineup/lineup.schemas.js";
import { addToInterclub, describeSelection, saveSelection, syncParticipant } from "../lineup/lineup.service.js";
import { notifyAnswer, notifyInterest, notifyPublished } from "./interclub-call.notifications.js";
import { acceptSchema, callInputSchema, reachQuerySchema } from "./interclub-call.schemas.js";
import { clubSummary, isOpen, nearbyClubIds, openWhere, toCallDto, today } from "./interclub-call.service.js";

const invalid = (res: Response, error: z.ZodError) => res.status(400).json({ error: "validation", issues: z.flattenError(error) });
const notFound = (res: Response) => res.status(404).json({ error: "interclub_call_not_found" });

/** Les coordonnées d'un club ne sont données qu'une fois la participation acceptée. */
const contactOf = async (clubId: string, status: string) => (status === "ACCEPTED" ? (await clubContact(clubId)).contact : null);

export async function getReach(req: Request, res: Response) {
  const parsed = reachQuerySchema.safeParse(req.query);
  if (!parsed.success) return invalid(res, parsed.error);
  res.json({ clubs: (await nearbyClubIds(req.clubId!, parsed.data.disciplines)).length });
}

export async function createCall(req: Request, res: Response) {
  const parsed = callInputSchema.safeParse(req.body);
  if (!parsed.success) return invalid(res, parsed.error);
  const { date, place, message } = parsed.data;
  const disciplines = [...new Set(parsed.data.disciplines)];
  if (new Date(date) <= today()) return res.status(400).json({ error: "date_passed" });

  const targets = await nearbyClubIds(req.clubId!, disciplines);
  const call = await prisma.interclubCall.create({
    data: { clubId: req.clubId!, date: new Date(date), place, disciplines, message, targets: { create: targets.map((clubId) => ({ clubId })) } },
    include: { club: clubSummary },
  });
  for (const clubId of targets) notifyPublished(clubId, call, call.club.name);
  res.status(201).json({ ...toCallDto(call), sentTo: targets.length, responses: [] });
}

/** Mes annonces d'interclub, avec les réponses. */
export async function listMine(req: Request, res: Response) {
  const calls = await prisma.interclubCall.findMany({
    where: { clubId: req.clubId },
    include: { club: clubSummary, _count: { select: { targets: true } }, responses: { include: { club: clubSummary }, orderBy: { createdAt: "asc" } } },
    orderBy: { date: "desc" },
    take: 50,
  });
  res.json(
    await Promise.all(
      calls.map(async (c) => ({
        ...toCallDto(c),
        sentTo: c._count.targets,
        responses: await Promise.all(
          c.responses.map(async (r) => ({
            id: r.id,
            status: r.status,
            club: r.club,
            boxers: await describeSelection(r.clubId, r),
            contact: await contactOf(r.clubId, r.status),
          })),
        ),
      })),
    ),
  );
}

/** Annonces reçues : ouvertes et envoyées à mon club, ou auxquelles il a répondu. */
export async function listReceived(req: Request, res: Response) {
  const calls = await prisma.interclubCall.findMany({
    where: { OR: [{ ...openWhere(), targets: { some: { clubId: req.clubId } } }, { responses: { some: { clubId: req.clubId } } }] },
    include: { club: clubSummary, responses: { where: { clubId: req.clubId } } },
    orderBy: { date: "asc" },
    take: 50,
  });
  res.json(
    await Promise.all(
      calls.map(async (c) => {
        const mine = c.responses[0];
        return {
          ...toCallDto(c),
          myResponse: mine
            ? { id: mine.id, status: mine.status, fighterIds: mine.fighterIds, memberIds: mine.memberIds, contact: await contactOf(c.clubId, mine.status) }
            : null,
        };
      }),
    ),
  );
}

/** « Nous participons », avec les boxeurs choisis. */
export async function respond(req: Request, res: Response) {
  const parsed = selectionSchema.safeParse(req.body);
  if (!parsed.success) return invalid(res, parsed.error);
  const call = await prisma.interclubCall.findFirst({
    where: { id: String(req.params.id), targets: { some: { clubId: req.clubId } } },
  });
  if (!call) return notFound(res);
  if (!isOpen(call)) return res.status(409).json({ error: "closed" });
  const selection = await saveSelection(req.clubId!, parsed.data);
  if (typeof selection === "string") return res.status(400).json({ error: selection });
  const { count } = await prisma.interclubCallResponse.createMany({ data: { callId: call.id, clubId: req.clubId!, ...selection }, skipDuplicates: true });
  if (!count) return res.status(409).json({ error: "already_responded" });
  notifyInterest(call.clubId, call, req.user!.club!.name);
  res.status(201).json({ ok: true });
}

/** Le club qui a répondu modifie ses boxeurs, jusqu'au jour de l'interclub. */
export async function updateMySelection(req: Request, res: Response) {
  const parsed = selectionSchema.safeParse(req.body);
  if (!parsed.success) return invalid(res, parsed.error);
  const response = await prisma.interclubCallResponse.findUnique({
    where: { callId_clubId: { callId: String(req.params.id), clubId: req.clubId! } },
    include: { call: true },
  });
  if (!response) return notFound(res);
  if (response.status === "DECLINED" || response.call.date < today()) return res.status(409).json({ error: "closed" });
  const selection = await saveSelection(req.clubId!, parsed.data);
  if (typeof selection === "string") return res.status(400).json({ error: selection });

  await prisma.$transaction(async (tx) => {
    await tx.interclubCallResponse.update({ where: { id: response.id }, data: selection });
    // Déjà ajouté à un interclub : ses boxeurs suivent la sélection.
    if (response.participantId) await syncParticipant(tx, response.participantId, req.clubId!, selection);
  });
  res.json({ ok: true });
}

async function loadPending(req: Request, res: Response) {
  const call = await prisma.interclubCall.findFirst({ where: { id: String(req.params.id), clubId: req.clubId }, include: { club: clubSummary } });
  if (!call) return void notFound(res);
  const response = await prisma.interclubCallResponse.findFirst({
    where: { id: String(req.params.responseId), callId: call.id },
    include: { club: clubSummary },
  });
  if (!response) return void res.status(404).json({ error: "response_not_found" });
  if (response.status !== "PENDING") return void res.status(409).json({ error: "already_answered" });
  return { call, response };
}

/** Accepte un club (plusieurs peuvent l'être) et, si demandé, l'ajoute aux participants d'un de mes interclubs. */
export async function acceptResponse(req: Request, res: Response) {
  const parsed = acceptSchema.safeParse(req.body ?? {});
  if (!parsed.success) return invalid(res, parsed.error);
  const loaded = await loadPending(req, res);
  if (!loaded) return;
  const { call, response } = loaded;
  const { interclubId } = parsed.data;

  const interclub = interclubId
    ? await prisma.interclub.findFirst({ where: { id: interclubId, clubId: req.clubId }, include: { participants: true } })
    : null;
  if (interclubId && !interclub) return res.status(404).json({ error: "interclub_not_found" });

  await prisma.$transaction(async (tx) => {
    const participantId = interclub ? await addToInterclub(tx, interclub, { id: response.clubId, name: response.club.name }, response) : null;
    await tx.interclubCallResponse.update({ where: { id: response.id }, data: { status: "ACCEPTED", respondedAt: new Date(), participantId } });
  });
  notifyAnswer(response.clubId, call, call.club.name, true);
  res.json({ ok: true });
}

export async function declineResponse(req: Request, res: Response) {
  const loaded = await loadPending(req, res);
  if (!loaded) return;
  await prisma.interclubCallResponse.update({ where: { id: loaded.response.id }, data: { status: "DECLINED", respondedAt: new Date() } });
  notifyAnswer(loaded.response.clubId, loaded.call, loaded.call.club.name, false);
  res.json({ ok: true });
}

/** Clôture : les demandes en attente sont déclinées. */
export async function closeCall(req: Request, res: Response) {
  const call = await prisma.interclubCall.findFirst({
    where: { id: String(req.params.id), clubId: req.clubId },
    include: { club: clubSummary, responses: { where: { status: "PENDING" } } },
  });
  if (!call) return notFound(res);
  if (call.closedAt) return res.status(409).json({ error: "closed" });
  const now = new Date();
  await prisma.$transaction([
    prisma.interclubCallResponse.updateMany({ where: { callId: call.id, status: "PENDING" }, data: { status: "DECLINED", respondedAt: now } }),
    prisma.interclubCall.update({ where: { id: call.id }, data: { closedAt: now } }),
  ]);
  for (const r of call.responses) notifyAnswer(r.clubId, call, call.club.name, false);
  res.json({ ok: true });
}
