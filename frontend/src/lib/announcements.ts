import { api } from "./api";
import { fighterName, formatWeight } from "./fighters";
import type { ClubSummary, Discipline, Fighter, ProposalStatus } from "./fighters";
import { intlLocale, plural, t } from "../i18n";

export type AnnouncementKind = "SEEK" | "OFFER";
export type CloseReason = "FOUND" | "CANCELLED" | "OTHER" | "EXPIRED";

export interface Announcement {
  id: string;
  kind: AnnouncementKind;
  /** Recherche d'un partenaire de sparring. */
  sparring: boolean;
  status: "ACTIVE" | "CLOSED";
  closeReason: CloseReason | null;
  /** Combat dans moins de 3 semaines (annonce active). */
  urgent: boolean;
  club: ClubSummary;
  /** Combattant du club (annonce SEEK). */
  fighter: Fighter | null;
  discipline: Discipline;
  weightClassKg: number;
  /** « 2026-12-12 » */
  fightDate: string;
  place: string;
  minFights: number | null;
  maxFights: number | null;
  minWins: number | null;
  maxLosses: number | null;
  purse: string | null;
  message: string;
  createdAt: string;
  closedAt: string | null;
  /** Nombre de clubs compatibles qui l'ont reçue. */
  sentTo: number;
  responseCount: number;
  newResponseCount: number;
}

export interface AnnouncementResponse {
  id: string;
  status: ProposalStatus;
  isNew: boolean;
  createdAt: string;
  respondedAt: string | null;
  /** Proposition créée à l'acceptation (annonce SEEK) : écran « Contact débloqué ». */
  proposalId: string | null;
  /** Nul tant que le combattant n'est pas débloqué (crédits) : son club et ses coordonnées restent masqués. */
  club: { id: string; name: string; city?: string } | null;
  /** Ville du club qui a répondu : toujours visible, même avant le déblocage. */
  clubCity: string;
  unlocked: boolean;
  fighter: Fighter;
  compatibility: "very" | "ok";
}

export interface AnnouncementDetail extends Announcement {
  responses: AnnouncementResponse[];
}

export interface MyResponse {
  id: string;
  status: ProposalStatus;
  fighterId: string;
  proposalId: string | null;
  createdAt: string;
  respondedAt: string | null;
}

/** Annonce d'un autre club reçue dans mes notifications. */
export interface ReceivedAnnouncement extends Omit<Announcement, "responseCount" | "newResponseCount"> {
  myResponses: MyResponse[];
}

export interface AnnouncementInput {
  kind: AnnouncementKind;
  sparring: boolean;
  fighterId: string | null;
  discipline: Discipline;
  weightClassKg: number;
  fightDate: string;
  place: string;
  minFights: number | null;
  maxFights: number | null;
  minWins: number | null;
  maxLosses: number | null;
  purse: string | null;
  message: string;
}

export interface ResponseContact {
  announcement: Announcement;
  fighter: Fighter;
  mine: "announcer" | "responder";
  club: { name: string; city: string; postalCode: string };
  contact: { whatsapp: string | null; email: string | null; phone: string | null };
}

export type Criteria = Pick<AnnouncementInput, "discipline" | "weightClassKg" | "minFights" | "maxFights" | "minWins" | "maxLosses">;

export const listAnnouncements = (status: "active" | "closed") =>
  api<{ counts: { active: number; closed: number }; items: Announcement[] }>(`/announcements?status=${status}`);
export const getAnnouncement = (id: string) => api<AnnouncementDetail>(`/announcements/${id}`);
export const createAnnouncement = (input: AnnouncementInput) => api<Announcement>("/announcements", { method: "POST", body: input });
export const closeAnnouncement = (id: string, reason: Exclude<CloseReason, "EXPIRED">) =>
  api<{ ok: true }>(`/announcements/${id}/close`, { method: "POST", body: { reason } });
export const acceptResponse = (id: string, responseId: string) =>
  api<{ responseId: string; proposalId: string | null }>(`/announcements/${id}/responses/${responseId}/accept`, { method: "POST" });
export const declineResponse = (id: string, responseId: string) =>
  api<{ ok: true }>(`/announcements/${id}/responses/${responseId}/decline`, { method: "POST" });
export const getResponseContact = (id: string, responseId: string) =>
  api<ResponseContact>(`/announcements/${id}/responses/${responseId}/contact`);
export const listReceivedAnnouncements = () => api<ReceivedAnnouncement[]>("/announcements/received");
export const respondToAnnouncement = (id: string, fighterId: string) =>
  api<MyResponse>(`/announcements/${id}/responses`, { method: "POST", body: { fighterId } });

export function reachQuery(c: Criteria) {
  const params = new URLSearchParams({ discipline: c.discipline, weightClassKg: String(c.weightClassKg) });
  for (const key of ["minFights", "maxFights", "minWins", "maxLosses"] as const) {
    if (c[key] !== null) params.set(key, String(c[key]));
  }
  return params.toString();
}
export const getReach = (c: Criteria) => api<{ clubs: number }>(`/announcements/reach?${reachQuery(c)}`);

/** Une annonce est urgente si le combat a lieu dans moins de 3 semaines. */
export function isUrgentDate(date: string, now = new Date()) {
  if (!date) return false;
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return new Date(date).getTime() - today < 21 * 86_400_000;
}

const dateFormat = (withYear: boolean) =>
  new Intl.DateTimeFormat(intlLocale, { day: "numeric", month: "long", year: withYear ? "numeric" : undefined, timeZone: "UTC" });
/** « 12 décembre » ou « 12 décembre 2026 » */
export const formatDay = (iso: string, withYear = false) => dateFormat(withYear).format(new Date(iso.slice(0, 10)));

/** « Yanis M. cherche un −71 kg », « Yanis M. cherchait un −71 kg » (clôturée), « Recherche d'un −75 kg » (sans combattant). */
export function announcementTitle(a: Pick<Announcement, "kind" | "sparring" | "fighter" | "weightClassKg" | "status">) {
  const weight = formatWeight(a.weightClassKg);
  if (!a.fighter) return a.sparring ? t("Recherche d'un sparring {weight}", { weight }) : t("Recherche d'un {weight}", { weight });
  const params = { name: fighterName(a.fighter), weight };
  if (a.sparring) return a.status === "CLOSED" ? t("{name} cherchait un sparring {weight}", params) : t("{name} cherche un sparring {weight}", params);
  return a.status === "CLOSED" ? t("{name} cherchait un {weight}", params) : t("{name} cherche un {weight}", params);
}

/** Titre vu par les clubs qui reçoivent l'annonce : « Lyon Fight Academy cherche un −71 kg ». */
export const receivedTitle = (a: Pick<Announcement, "club" | "sparring" | "weightClassKg">) => {
  const params = { name: a.club.name, weight: formatWeight(a.weightClassKg) };
  return a.sparring ? t("{name} cherche un sparring {weight}", params) : t("{name} cherche un {weight}", params);
};

const fights = (n: number) => plural(n, "{n} combat", "{n} combats");

/** « 8 combats ou plus · 4 défaites maximum » ; « Sans critère » si rien n'est demandé. */
export function criteriaLabel(c: Pick<Announcement, "minFights" | "maxFights" | "minWins" | "maxLosses">) {
  const parts: string[] = [];
  if (c.minFights !== null && c.maxFights !== null) parts.push(t("{min} à {max}", { min: c.minFights, max: fights(c.maxFights) }));
  else if (c.minFights !== null) parts.push(t("{count} ou plus", { count: fights(c.minFights) }));
  else if (c.maxFights !== null) parts.push(t("{count} maximum", { count: fights(c.maxFights) }));
  if (c.minWins !== null) parts.push(t("{count} ou plus", { count: plural(c.minWins, "{n} victoire", "{n} victoires") }));
  if (c.maxLosses !== null) parts.push(t("{count} maximum", { count: plural(c.maxLosses, "{n} défaite", "{n} défaites") }));
  return parts.length > 0 ? parts.join(" · ") : t("Sans critère");
}

/** « bourse 150 € » à partir de « 150 € de défraiement » (montant seul s'il est trouvé). */
export const purseShort = (purse: string) => t("bourse {amount}", { amount: purse.match(/\d[\d\s.,]*\s?€/)?.[0].trim() ?? purse });

const CLOSED_LABEL: Record<CloseReason, string> = {
  FOUND: t("Clôturée · adversaire trouvé"),
  CANCELLED: t("Clôturée · combat annulé"),
  OTHER: t("Clôturée"),
  EXPIRED: t("Clôturée · date passée"),
};
const SPARRING_CLOSED_LABEL: Partial<Record<CloseReason, string>> = {
  FOUND: t("Clôturée · partenaire trouvé"),
  CANCELLED: t("Clôturée · sparring annulé"),
};
export const closedLabel = (reason: CloseReason | null, sparring = false) =>
  (sparring && reason ? SPARRING_CLOSED_LABEL[reason] : undefined) ?? CLOSED_LABEL[reason ?? "OTHER"];

/** « 3 réponses · 2 nouvelles », « 1 réponse », « Aucune réponse » ; `fresh` : il y a des nouvelles réponses. */
export function responsesLabel(a: Pick<Announcement, "responseCount" | "newResponseCount">) {
  if (a.responseCount === 0) return { text: t("Aucune réponse"), fresh: false };
  const base = plural(a.responseCount, "{n} réponse", "{n} réponses");
  return a.newResponseCount > 0
    ? { text: `${base} · ${plural(a.newResponseCount, "{n} nouvelle", "{n} nouvelles")}`, fresh: true }
    : { text: base, fresh: false };
}

/** « 12 combats · 8 V · 4 D » (palmarès de la discipline de l'annonce). */
export const recordLabel = (f: Pick<Fighter, "fights" | "wins" | "losses">) => t("{fights} · {wins} V · {losses} D", { fights: fights(f.fights), wins: f.wins, losses: f.losses });

/** Catégorie du combattant la plus proche de celle de l'annonce (« Karim B. · −71 kg »). */
export const closestWeight = (f: Pick<Fighter, "weightClassesKg">, target: number) =>
  [...f.weightClassesKg].sort((a, b) => Math.abs(a - target) - Math.abs(b - target))[0] ?? target;

/** Annonces reçues qui attendent encore une réponse de mon club (compteur de l'onglet Notifications). */
export const unansweredCount = (items: ReceivedAnnouncement[]) => items.filter((a) => a.status === "ACTIVE" && a.myResponses.length === 0).length;
