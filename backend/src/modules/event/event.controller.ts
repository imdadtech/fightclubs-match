import type { Request, Response } from "express";
import { z } from "zod";
import { randomUUID } from "node:crypto";
import { prisma } from "../../db/prisma.js";
import { logger } from "../../lib/logger.js";
import { posterStorage } from "./poster.storage.js";
import { eventInputSchema, impressionsSchema } from "./event.schemas.js";
import type { EventInput } from "./event.schemas.js";
import { eventInclude, isoDate, liveWhere, phaseOf, toEventDto, toOwnerEventDto, today } from "./event.service.js";

const invalid = (res: Response, error: z.ZodError) => res.status(400).json({ error: "validation", issues: z.flattenError(error) });

/** Événement du club connecté (sinon 404, sans révéler son existence). */
async function loadOwn(req: Request, res: Response) {
  const event = await prisma.clubEvent.findFirst({
    where: { id: String(req.params.id), clubId: req.clubId },
    include: eventInclude,
  });
  if (!event) res.status(404).json({ error: "event_not_found" });
  return event ?? undefined;
}

const toData = (input: EventInput) => ({
  title: input.title,
  type: input.type,
  disciplines: [...new Set(input.disciplines)],
  eventDate: new Date(`${input.eventDate}T00:00:00.000Z`),
  place: input.place,
  description: input.description,
  link: input.link,
});

/** Public : événements mis en avant en ce moment (galas et tournois d'ici 7 jours, stages à venir), les plus proches d'abord. */
export async function listFeatured(_req: Request, res: Response) {
  const events = await prisma.clubEvent.findMany({
    where: liveWhere(),
    include: eventInclude,
    orderBy: [{ eventDate: "asc" }, { createdAt: "asc" }],
  });
  res.set("Cache-Control", "public, max-age=60").json(events.map(toEventDto));
}

/**
 * Public : la page d'accueil signale les événements qu'elle vient d'afficher (une fois par visiteur et par session).
 * Seuls les événements mis en avant sont comptés. `updatedAt` n'est pas touché : il sert à rafraîchir l'affiche en cache.
 */
export async function recordImpressions(req: Request, res: Response) {
  const parsed = impressionsSchema.safeParse(req.body);
  if (!parsed.success) return invalid(res, parsed.error);
  const live = await prisma.clubEvent.findMany({ where: { ...liveWhere(), id: { in: parsed.data.ids } }, select: { id: true } });
  if (live.length > 0) {
    const ids = live.map((e) => e.id);
    await prisma.$executeRaw`UPDATE "ClubEvent" SET "impressions" = "impressions" + 1 WHERE "id" = ANY(${ids}::text[])`;
  }
  res.status(204).end();
}

/** Mes événements : à venir (les plus proches d'abord), puis passés (les plus récents d'abord). */
export async function listMine(req: Request, res: Response) {
  const events = await prisma.clubEvent.findMany({
    where: { clubId: req.clubId },
    include: eventInclude,
    orderBy: { eventDate: "asc" },
  });
  const upcoming = events.filter((e) => e.eventDate >= today());
  const past = events.filter((e) => e.eventDate < today()).reverse();
  res.json([...upcoming, ...past].map(toOwnerEventDto));
}

export async function getEvent(req: Request, res: Response) {
  const event = await loadOwn(req, res);
  if (event) res.json(toOwnerEventDto(event));
}

export async function createEvent(req: Request, res: Response) {
  const parsed = eventInputSchema.safeParse(req.body);
  if (!parsed.success) return invalid(res, parsed.error);
  if (parsed.data.eventDate < isoDate(today())) return res.status(400).json({ error: "date_passed" });
  const created = await prisma.clubEvent.create({
    data: { ...toData(parsed.data), clubId: req.clubId! },
    include: eventInclude,
  });
  res.status(201).json(toOwnerEventDto(created));
}

/** Modifie un événement qui n'est pas encore passé. */
export async function updateEvent(req: Request, res: Response) {
  const parsed = eventInputSchema.safeParse(req.body);
  if (!parsed.success) return invalid(res, parsed.error);
  const existing = await loadOwn(req, res);
  if (!existing) return;
  if (phaseOf(existing) === "past") return res.status(409).json({ error: "past" });
  if (parsed.data.eventDate < isoDate(today())) return res.status(400).json({ error: "date_passed" });
  const updated = await prisma.clubEvent.update({
    where: { id: existing.id },
    data: toData(parsed.data),
    include: eventInclude,
  });
  res.json(toOwnerEventDto(updated));
}

export async function deleteEvent(req: Request, res: Response) {
  const existing = await loadOwn(req, res);
  if (!existing) return;
  await prisma.clubEvent.delete({ where: { id: existing.id } });
  if (existing.posterKey) void removeFile(existing.posterKey);
  res.status(204).end();
}

/** Supprime un fichier d'affiche devenu inutile ; un échec laisse seulement un fichier orphelin. */
async function removeFile(key: string) {
  try {
    await posterStorage?.remove(key);
  } catch (err) {
    logger.error("Suppression d'affiche impossible", err, { key });
  }
}

const EXTENSIONS: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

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
  if (phaseOf(existing) === "past") return res.status(409).json({ error: "past" });
  const body: unknown = req.body;
  const type = Buffer.isBuffer(body) ? imageType(body) : undefined;
  if (!Buffer.isBuffer(body) || !type) return res.status(400).json({ error: "invalid_image" });
  if (!posterStorage) {
    logger.error("POSTER_BUCKET n'est pas configuré : affiche refusée");
    return res.status(503).json({ error: "storage_unavailable" });
  }
  // Nouveau nom à chaque envoi : l'ancienne affiche en cache n'est jamais resservie à la place de la nouvelle.
  const key = `events/${existing.id}/${randomUUID()}.${EXTENSIONS[type]}`;
  await posterStorage.save(key, body, type);
  await prisma.clubEvent.update({ where: { id: existing.id }, data: { posterKey: key, posterType: type } });
  if (existing.posterKey) void removeFile(existing.posterKey);
  res.status(204).end();
}

export async function deletePoster(req: Request, res: Response) {
  const existing = await loadOwn(req, res);
  if (!existing) return;
  await prisma.clubEvent.update({ where: { id: existing.id }, data: { posterKey: null, posterType: null } });
  if (existing.posterKey) void removeFile(existing.posterKey);
  res.status(204).end();
}

/** Public : affiche d'un événement qui n'est pas passé (l'identifiant n'est pas devinable avant sa mise en avant). */
export async function getPoster(req: Request, res: Response) {
  const event = await prisma.clubEvent.findFirst({
    where: { id: String(req.params.id), eventDate: { gte: today() }, posterKey: { not: null } },
    select: { posterKey: true, posterType: true },
  });
  const bytes = event?.posterKey && posterStorage ? await posterStorage.read(event.posterKey) : null;
  if (!bytes || !event?.posterType) return res.status(404).json({ error: "poster_not_found" });
  res.set({ "Content-Type": event.posterType, "Cache-Control": "public, max-age=3600", "X-Content-Type-Options": "nosniff" }).send(bytes);
}
