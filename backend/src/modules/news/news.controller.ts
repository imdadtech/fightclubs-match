import { randomUUID } from "node:crypto";
import type { Request, Response } from "express";
import { z } from "zod";
import { prisma } from "../../db/prisma.js";
import { IMAGE_EXTENSIONS, imageType } from "../../lib/image.js";
import { logger } from "../../lib/logger.js";
import { sessionUser } from "../auth/session.js";
// Même stockage que les affiches d'événements.
import { posterStorage } from "../event/poster.storage.js";
import { moderationSchema, newsInputSchema, newsQuerySchema } from "./news.schemas.js";
import type { NewsInput } from "./news.schemas.js";
import { PAGE_SIZE, canEdit, newsInclude, toNewsDetail, toNewsSummary } from "./news.service.js";

const invalid = (res: Response, error: z.ZodError) => res.status(400).json({ error: "validation", issues: z.flattenError(error) });
const notFound = (res: Response) => res.status(404).json({ error: "news_not_found" });

/** Information que le compte peut modifier (sinon 404, sans révéler son existence si elle est masquée). */
async function loadEditable(req: Request, res: Response) {
  const item = await prisma.newsItem.findUnique({ where: { id: String(req.params.id) }, include: newsInclude });
  if (!item || !canEdit(item, req.user)) {
    notFound(res);
    return undefined;
  }
  return item;
}

const toData = (input: NewsInput) => ({ ...input, disciplines: [...new Set(input.disciplines)] });

/** Public : le mur, épinglées d'abord puis les plus récentes. Les informations masquées n'y sont pas. */
export async function listNews(req: Request, res: Response) {
  const parsed = newsQuerySchema.safeParse(req.query);
  if (!parsed.success) return invalid(res, parsed.error);
  const { category, discipline, page } = parsed.data;
  const rows = await prisma.newsItem.findMany({
    where: {
      hidden: false,
      ...(category.length && { category: { in: category } }),
      ...(discipline.length && { disciplines: { hasSome: discipline } }),
    },
    include: newsInclude,
    orderBy: [{ pinned: "desc" }, { createdAt: "desc" }, { id: "asc" }],
    skip: (page - 1) * PAGE_SIZE,
    // Une de plus pour savoir s'il reste une page.
    take: PAGE_SIZE + 1,
  });
  res.json({ items: rows.slice(0, PAGE_SIZE).map(toNewsSummary), hasMore: rows.length > PAGE_SIZE });
}

/** Public : le détail. Une information masquée n'est visible que de son auteur et de l'équipe. */
export async function getNews(req: Request, res: Response) {
  const viewer = await sessionUser(req);
  const item = await prisma.newsItem.findUnique({ where: { id: String(req.params.id) }, include: newsInclude });
  if (!item || (item.hidden && !viewer?.isAdmin && !canEdit(item, viewer))) return notFound(res);
  res.json(toNewsDetail(item, viewer));
}

/** Les informations publiées par le club connecté. */
export async function listMine(req: Request, res: Response) {
  const rows = await prisma.newsItem.findMany({ where: { clubId: req.clubId }, include: newsInclude, orderBy: { createdAt: "desc" } });
  res.json(rows.map(toNewsSummary));
}

/** Équipe : toutes les informations, masquées comprises. */
export async function listAll(_req: Request, res: Response) {
  const rows = await prisma.newsItem.findMany({ include: newsInclude, orderBy: { createdAt: "desc" }, take: 200 });
  res.json(rows.map(toNewsSummary));
}

async function create(req: Request, res: Response, clubId: string | null) {
  const parsed = newsInputSchema.safeParse(req.body);
  if (!parsed.success) return invalid(res, parsed.error);
  const created = await prisma.newsItem.create({ data: { ...toData(parsed.data), clubId }, include: newsInclude });
  res.status(201).json(toNewsDetail(created, req.user));
}

/** Publie au nom du club connecté. */
export const createClubNews = (req: Request, res: Response) => create(req, res, req.clubId!);

/** Équipe : publie au nom de FightClubs. */
export const createTeamNews = (req: Request, res: Response) => create(req, res, null);

export async function updateNews(req: Request, res: Response) {
  const parsed = newsInputSchema.safeParse(req.body);
  if (!parsed.success) return invalid(res, parsed.error);
  const existing = await loadEditable(req, res);
  if (!existing) return;
  const updated = await prisma.newsItem.update({ where: { id: existing.id }, data: toData(parsed.data), include: newsInclude });
  res.json(toNewsDetail(updated, req.user));
}

export async function deleteNews(req: Request, res: Response) {
  const existing = await loadEditable(req, res);
  if (!existing) return;
  await prisma.newsItem.delete({ where: { id: existing.id } });
  if (existing.imageKey) void removeFile(existing.imageKey);
  res.status(204).end();
}

/** Équipe : épingle ou masque. */
export async function moderateNews(req: Request, res: Response) {
  const parsed = moderationSchema.safeParse(req.body);
  if (!parsed.success) return invalid(res, parsed.error);
  const id = String(req.params.id);
  const existing = await prisma.newsItem.findUnique({ where: { id }, select: { updatedAt: true } });
  if (!existing) return notFound(res);
  // `updatedAt` inchangé : il sert à rafraîchir l'image en cache.
  await prisma.newsItem.update({ where: { id }, data: { ...parsed.data, updatedAt: existing.updatedAt } });
  res.status(204).end();
}

/** Supprime une image devenue inutile ; un échec laisse seulement un fichier orphelin. */
async function removeFile(key: string) {
  try {
    await posterStorage?.remove(key);
  } catch (err) {
    logger.error("Suppression d'image impossible", err, { key });
  }
}

/** Remplace l'image : le corps de la requête est l'image elle-même (JPEG, PNG ou WebP, 10 Mo maximum). */
export async function uploadImage(req: Request, res: Response) {
  const existing = await loadEditable(req, res);
  if (!existing) return;
  const body: unknown = req.body;
  const type = Buffer.isBuffer(body) ? imageType(body) : undefined;
  if (!Buffer.isBuffer(body) || !type) return res.status(400).json({ error: "invalid_image" });
  if (!posterStorage) {
    logger.error("POSTER_BUCKET n'est pas configuré : image refusée");
    return res.status(503).json({ error: "storage_unavailable" });
  }
  const key = `news/${existing.id}/${randomUUID()}.${IMAGE_EXTENSIONS[type]}`;
  await posterStorage.save(key, body, type);
  await prisma.newsItem.update({ where: { id: existing.id }, data: { imageKey: key, imageType: type } });
  if (existing.imageKey) void removeFile(existing.imageKey);
  res.status(204).end();
}

export async function deleteImage(req: Request, res: Response) {
  const existing = await loadEditable(req, res);
  if (!existing) return;
  await prisma.newsItem.update({ where: { id: existing.id }, data: { imageKey: null, imageType: null } });
  if (existing.imageKey) void removeFile(existing.imageKey);
  res.status(204).end();
}

export async function getImage(req: Request, res: Response) {
  const item = await prisma.newsItem.findUnique({
    where: { id: String(req.params.id) },
    select: { clubId: true, hidden: true, imageKey: true, imageType: true },
  });
  if (!item?.imageKey || !item.imageType) return res.status(404).json({ error: "image_not_found" });
  if (item.hidden) {
    const viewer = await sessionUser(req);
    if (!viewer?.isAdmin && !canEdit(item, viewer)) return res.status(404).json({ error: "image_not_found" });
  }
  const bytes = posterStorage ? await posterStorage.read(item.imageKey) : null;
  if (!bytes) return res.status(404).json({ error: "image_not_found" });
  // Cache court et privé pour une image masquée : elle ne doit pas rester dans un cache partagé.
  res
    .set({
      "Content-Type": item.imageType,
      "Cache-Control": item.hidden ? "private, no-store" : "public, max-age=3600",
      "X-Content-Type-Options": "nosniff",
    })
    .send(bytes);
}
