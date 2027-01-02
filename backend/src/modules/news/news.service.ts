import type { Prisma } from "../../generated/prisma/client.js";

/** Assez court pour que les événements restent accessibles sous le mur, sur la page d'accueil. */
export const PAGE_SIZE = 9;

export const newsInclude = { club: { select: { id: true, name: true, city: true } } } as const satisfies Prisma.NewsItemInclude;

type NewsRow = Prisma.NewsItemGetPayload<{ include: typeof newsInclude }>;

type Viewer = { clubId: string | null; isAdmin: boolean } | undefined;

/** Une information d'un club appartient à ce club ; une information de l'équipe, aux administrateurs. */
export const canEdit = (item: { clubId: string | null }, viewer: Viewer) =>
  !!viewer && (item.clubId ? item.clubId === viewer.clubId : viewer.isAdmin);

/** Carte du mur : tout sauf le texte complet. `hidden` n'est utile qu'à l'auteur et à l'équipe. */
export function toNewsSummary(n: NewsRow) {
  return {
    id: n.id,
    title: n.title,
    summary: n.summary,
    category: n.category,
    disciplines: n.disciplines,
    pinned: n.pinned,
    hidden: n.hidden,
    publishedAt: n.createdAt.toISOString(),
    hasImage: n.imageKey !== null,
    // Change à chaque modification : l'URL de l'image change, le navigateur ne ressert pas l'ancienne
    version: n.updatedAt.getTime(),
    club: n.club,
  };
}

export const toNewsDetail = (n: NewsRow, viewer: Viewer) => ({
  ...toNewsSummary(n),
  body: n.body,
  link: n.link,
  canEdit: canEdit(n, viewer),
});
