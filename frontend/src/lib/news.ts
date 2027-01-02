import { API_URL, api } from "./api";
import type { Discipline } from "./fighters";
import { t } from "../i18n";

export type NewsCategory = "RESULTS" | "COMPETITIONS" | "CLUB_LIFE" | "FEDERATIONS" | "HEALTH_RULES";

export const NEWS_CATEGORIES: { value: NewsCategory; label: string }[] = [
  { value: "RESULTS", label: t("Résultats") },
  { value: "COMPETITIONS", label: t("Compétitions") },
  { value: "CLUB_LIFE", label: t("Vie des clubs") },
  { value: "FEDERATIONS", label: t("Fédérations") },
  { value: "HEALTH_RULES", label: t("Santé et règlement") },
];
export const categoryLabel = (category: NewsCategory) => NEWS_CATEGORIES.find((c) => c.value === category)?.label ?? category;

export interface NewsSummary {
  id: string;
  title: string;
  summary: string;
  category: NewsCategory;
  disciplines: Discipline[];
  pinned: boolean;
  /** Masquée au public par l'équipe. */
  hidden: boolean;
  publishedAt: string;
  hasImage: boolean;
  version: number;
  /** null : publiée par l'équipe FightClubs. */
  club: { id: string; name: string; city: string } | null;
}

export interface NewsDetail extends NewsSummary {
  body: string;
  link: string | null;
  canEdit: boolean;
}

export interface NewsInput {
  title: string;
  summary: string;
  body: string;
  category: NewsCategory;
  disciplines: Discipline[];
  link: string | null;
}

export interface NewsFilter {
  categories: NewsCategory[];
  disciplines: Discipline[];
  /** Les seules informations du club connecté. */
  mine: boolean;
}

export const NO_NEWS_FILTER: NewsFilter = { categories: [], disciplines: [], mine: false };

export const authorName = (n: Pick<NewsSummary, "club">) => n.club?.name ?? "FightClubs";

export function listNews(filter: NewsFilter, page: number) {
  const query = new URLSearchParams({ page: String(page) });
  if (filter.categories.length) query.set("category", filter.categories.join(","));
  if (filter.disciplines.length) query.set("discipline", filter.disciplines.join(","));
  if (filter.mine) query.set("mine", "1");
  return api<{ items: NewsSummary[]; hasMore: boolean }>(`/news?${query}`);
}
export const getNews = (id: string) => api<NewsDetail>(`/news/${id}`);
export const listAllNews = () => api<NewsSummary[]>("/news/admin");
/** `team` : au nom de FightClubs (administrateurs). */
export const createNews = (input: NewsInput, team: boolean) =>
  api<NewsDetail>(team ? "/news/admin" : "/news", { method: "POST", body: input });
export const updateNews = (id: string, input: NewsInput) => api<NewsDetail>(`/news/${id}`, { method: "PUT", body: input });
export const deleteNews = (id: string) => api<void>(`/news/${id}`, { method: "DELETE" });
export const moderateNews = (id: string, change: { pinned?: boolean; hidden?: boolean }) =>
  api<void>(`/news/admin/${id}`, { method: "PATCH", body: change });
export const uploadNewsImage = (id: string, image: Blob) => api<void>(`/news/${id}/image`, { method: "PUT", file: image });
export const deleteNewsImage = (id: string) => api<void>(`/news/${id}/image`, { method: "DELETE" });
export const newsImageUrl = (n: Pick<NewsSummary, "id" | "version">) => `${API_URL}/news/${n.id}/image?v=${n.version}`;
