import type { Request, Response } from "express";
import { z } from "zod";
import { prisma } from "../../db/prisma.js";
import { eventInputSchema } from "./event.schemas.js";
import type { EventInput } from "./event.schemas.js";
import { eventInclude, isoDate, liveWhere, phaseOf, toEventDto, today, withoutPoster } from "./event.service.js";

const invalid = (res: Response, error: z.ZodError) => res.status(400).json({ error: "validation", issues: z.flattenError(error) });

/** Événement du club connecté (sinon 404, sans révéler son existence). */
async function loadOwn(req: Request, res: Response) {
  const event = await prisma.clubEvent.findFirst({
    where: { id: String(req.params.id), clubId: req.clubId },
    include: eventInclude,
    omit: withoutPoster,
  });
  if (!event) res.status(404).json({ error: "event_not_found" });
  return event ?? undefined;
}

const toData = (input: EventInput) => ({
  title: input.title,
  type: input.type,
  discipline: input.discipline ?? null,
  eventDate: new Date(`${input.eventDate}T00:00:00.000Z`),
  place: input.place,
  description: input.description,
  link: input.link,
});

/** Public : événements mis en avant en ce moment (de aujourd'hui à dans 7 jours), les plus proches d'abord. */
export async function listFeatured(_req: Request, res: Response) {
  const events = await prisma.clubEvent.findMany({
    where: liveWhere(),
    include: eventInclude,
    omit: withoutPoster,
    orderBy: [{ eventDate: "asc" }, { createdAt: "asc" }],
  });
  res.set("Cache-Control", "public, max-age=60").json(events.map(toEventDto));
}

/** Mes événements : à venir (les plus proches d'abord), puis passés (les plus récents d'abord). */
export async function listMine(req: Request, res: Response) {
  const events = await prisma.clubEvent.findMany({
    where: { clubId: req.clubId },
    include: eventInclude,
    omit: withoutPoster,
    orderBy: { eventDate: "asc" },
  });
  const upcoming = events.filter((e) => e.eventDate >= today());
  const past = events.filter((e) => e.eventDate < today()).reverse();
  res.json([...upcoming, ...past].map(toEventDto));
}

export async function getEvent(req: Request, res: Response) {
  const event = await loadOwn(req, res);
  if (event) res.json(toEventDto(event));
}

export async function createEvent(req: Request, res: Response) {
  const parsed = eventInputSchema.safeParse(req.body);
  if (!parsed.success) return invalid(res, parsed.error);
  if (parsed.data.eventDate < isoDate(today())) return res.status(400).json({ error: "date_passed" });
  const created = await prisma.clubEvent.create({
    data: { ...toData(parsed.data), clubId: req.clubId! },
    include: eventInclude,
    omit: withoutPoster,
  });
  res.status(201).json(toEventDto(created));
}

/** Modifie un événement qui n'est pas encore passé. */
export async function updateEvent(req: Request, res: Response) {
  const parsed = eventInputSchema.safeParse(req.body);
  if (!parsed.success) return invalid(res, parsed.error);
  const existing = await loadOwn(req, res);
  if (!existing) return;
  if (phaseOf(existing.eventDate) === "past") return res.status(409).json({ error: "past" });
  if (parsed.data.eventDate < isoDate(today())) return res.status(400).json({ error: "date_passed" });
  const updated = await prisma.clubEvent.update({
    where: { id: existing.id },
    data: toData(parsed.data),
    include: eventInclude,
    omit: withoutPoster,
  });
  res.json(toEventDto(updated));
}

export async function deleteEvent(req: Request, res: Response) {
  const existing = await loadOwn(req, res);
  if (!existing) return;
  await prisma.clubEvent.delete({ where: { id: existing.id } });
  res.status(204).end();
}

/** Types d'image acceptés, reconnus à leurs premiers octets (l'en-tête Content-Type ne suffit pas). */
function imageType(bytes: Buffer) {
  if (bytes.length > 12 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (bytes.length > 12 && bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (bytes.length > 12 && bytes.subarray(0, 4).toString("latin1") === "RIFF" && bytes.subarray(8, 12).toString("latin1") === "WEBP") return "image/webp";
  return undefined;
}

/** Remplace l'affiche : le corps de la requête est l'image elle-même (JPEG, PNG ou WebP, 10 Mo maximum). */
export async function uploadPoster(req: Request, res: Response) {
  const existing = await loadOwn(req, res);
  if (!existing) return;
  if (phaseOf(existing.eventDate) === "past") return res.status(409).json({ error: "past" });
  const body: unknown = req.body;
  const type = Buffer.isBuffer(body) ? imageType(body) : undefined;
  if (!Buffer.isBuffer(body) || !type) return res.status(400).json({ error: "invalid_image" });
  await prisma.clubEvent.update({ where: { id: existing.id }, data: { poster: new Uint8Array(body), posterType: type } });
  res.status(204).end();
}

export async function deletePoster(req: Request, res: Response) {
  const existing = await loadOwn(req, res);
  if (!existing) return;
  await prisma.clubEvent.update({ where: { id: existing.id }, data: { poster: null, posterType: null } });
  res.status(204).end();
}

/** Public : affiche d'un événement qui n'est pas passé (l'identifiant n'est pas devinable avant sa mise en avant). */
export async function getPoster(req: Request, res: Response) {
  const event = await prisma.clubEvent.findFirst({
    where: { id: String(req.params.id), eventDate: { gte: today() }, posterType: { not: null } },
    select: { poster: true, posterType: true },
  });
  if (!event?.poster || !event.posterType) return res.status(404).json({ error: "poster_not_found" });
  res
    .set({ "Content-Type": event.posterType, "Cache-Control": "public, max-age=3600", "X-Content-Type-Options": "nosniff" })
    .send(Buffer.from(event.poster));
}
