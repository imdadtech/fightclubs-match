import { API_URL, api } from "./api";
import { formatDay } from "./announcements";
import type { Discipline } from "./fighters";
import { plural, t } from "../i18n";

export type EventType = "GALA" | "TOURNAMENT" | "STAGE";
/** « scheduled » : pas encore mis en avant · « live » : mis en avant · « past » : date passée. */
export type EventPhase = "scheduled" | "live" | "past";

export const EVENT_TYPES: { value: EventType; label: string }[] = [
  { value: "GALA", label: t("Gala") },
  { value: "TOURNAMENT", label: t("Tournoi") },
  { value: "STAGE", label: t("Stage") },
];
export const eventTypeLabel = (type: EventType) => EVENT_TYPES.find((t) => t.value === type)?.label ?? type;

/** Nombre de jours avant sa date à partir duquel un gala ou un tournoi est mis en avant. */
export const HIGHLIGHT_DAYS = 7;
/** Galas et tournois attendent 7 jours avant leur date ; un stage est mis en avant dès sa publication. */
export const isWindowed = (type: EventType) => type === "GALA" || type === "TOURNAMENT";

export interface ClubEvent {
  id: string;
  title: string;
  type: EventType;
  disciplines: Discipline[];
  /** « 2026-12-12 » */
  eventDate: string;
  /** Premier jour de mise en avant. */
  visibleFrom: string;
  phase: EventPhase;
  place: string;
  description: string;
  link: string | null;
  hasPoster: boolean;
  /** Nombre d'affichages sur la page d'accueil ; renvoyé seulement au club qui a publié l'événement. */
  impressions?: number;
  /** Change à chaque modification : rafraîchit l'affiche en cache. */
  version: number;
  club: { id: string; name: string; city: string };
}

export interface EventInput {
  title: string;
  type: EventType;
  disciplines: Discipline[];
  eventDate: string;
  place: string;
  description: string;
  link: string | null;
}

export const listFeaturedEvents = () => api<ClubEvent[]>("/events/featured");
export const listMyEvents = () => api<ClubEvent[]>("/events");
/** Signale à l'API les événements affichés sur l'accueil. Sans effet visible : un échec est ignoré. */
export const recordImpressions = (ids: string[]) =>
  api<void>("/events/impressions", { method: "POST", body: { ids } }).catch(() => undefined);
export const getEvent = (id: string) => api<ClubEvent>(`/events/${id}`);
export const createEvent = (input: EventInput) => api<ClubEvent>("/events", { method: "POST", body: input });
export const updateEvent = (id: string, input: EventInput) => api<ClubEvent>(`/events/${id}`, { method: "PUT", body: input });
export const deleteEvent = (id: string) => api<void>(`/events/${id}`, { method: "DELETE" });
export const uploadPoster = (id: string, image: Blob) => api<void>(`/events/${id}/poster`, { method: "PUT", file: image });
export const deletePoster = (id: string) => api<void>(`/events/${id}/poster`, { method: "DELETE" });
export const posterUrl = (e: Pick<ClubEvent, "id" | "version">) => `${API_URL}/events/${e.id}/poster?v=${e.version}`;

/** Jours entre aujourd'hui et la date (0 = aujourd'hui), à minuit UTC comme côté API. */
export function daysUntil(date: string, now = new Date()) {
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((new Date(date.slice(0, 10)).getTime() - today) / 86_400_000);
}

/** « Aujourd'hui », « Demain », « Dans 5 jours » ; vide si la date est passée. */
export function countdown(date: string, now = new Date()) {
  const days = daysUntil(date, now);
  if (days < 0) return "";
  if (days === 0) return t("Aujourd'hui");
  return days === 1 ? t("Demain") : t("Dans {days} jours", { days });
}

/** Statut vu par le club qui a publié l'événement. */
export function phaseLabel(e: Pick<ClubEvent, "phase" | "visibleFrom">) {
  if (e.phase === "live") return t("Mis en avant");
  if (e.phase === "past") return t("Terminé");
  return t("Programmé · dès le {v}", { v: formatDay(e.visibleFrom) });
}

/** Premier jour de mise en avant d'un gala ou d'un tournoi (« 2026-12-12 » → « 2026-12-05 »). */
export function visibleFromDate(date: string) {
  const d = new Date(`${date.slice(0, 10)}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - HIGHLIGHT_DAYS);
  return d.toISOString().slice(0, 10);
}

/** « 0 impression », « 1 impression », « 12 impressions ». */
export const impressionsLabel = (n: number) => plural(n, "{n} impression", "{n} impressions");

const SEEN_KEY = "events:impressions";

/** Compte les événements affichés sur l'accueil, une fois par session de navigation (un rechargement ne recompte pas). */
export function countNewImpressions(ids: string[]) {
  let seen: string[] = [];
  try {
    seen = JSON.parse(sessionStorage.getItem(SEEN_KEY) ?? "[]") as string[];
  } catch {
    // stockage indisponible : on compte sans mémoire
  }
  const fresh = ids.filter((id) => !seen.includes(id));
  if (fresh.length === 0) return;
  try {
    sessionStorage.setItem(SEEN_KEY, JSON.stringify([...seen, ...fresh]));
  } catch {
    // ignoré
  }
  void recordImpressions(fresh.slice(0, 50));
}

export interface EventFilter {
  /** Vide : toutes les disciplines. Un événement correspond s'il en pratique au moins une. */
  disciplines: Discipline[];
  /** Vide : tous les types. */
  types: EventType[];
}

export const NO_EVENT_FILTER: EventFilter = { disciplines: [], types: [] };
export const isFiltering = (f: EventFilter) => f.disciplines.length > 0 || f.types.length > 0;

/** Garde les événements du ou des types choisis ET d'au moins une des disciplines choisies (un événement sans discipline n'en fait partie d'aucune). */
export const filterEvents = <E extends Pick<ClubEvent, "type" | "disciplines">>(events: E[], f: EventFilter): E[] =>
  events.filter(
    (e) =>
      (f.types.length === 0 || f.types.includes(e.type)) &&
      (f.disciplines.length === 0 || e.disciplines.some((d) => f.disciplines.includes(d))),
  );
