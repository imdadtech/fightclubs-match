import { api } from "./api";
import { formatNumber, intlLocale, plural, t } from "../i18n";

export type Discipline = "BOXE_ANGLAISE" | "MUAY_THAI" | "KICK_BOXING" | "K1" | "SAVATE_BOXE_FRANCAISE" | "ART_MARTIAL" | "MMA";

export const DISCIPLINES: { value: Discipline; label: string }[] = [
  { value: "BOXE_ANGLAISE", label: t("Boxe anglaise") },
  { value: "MUAY_THAI", label: t("Muay-thaï") },
  { value: "KICK_BOXING", label: "Kick-boxing" },
  { value: "K1", label: "K-1" },
  { value: "SAVATE_BOXE_FRANCAISE", label: t("Savate boxe française") },
  { value: "ART_MARTIAL", label: t("Art martial") },
  { value: "MMA", label: "MMA" },
];
export const disciplineLabel = (d: Discipline) => DISCIPLINES.find((x) => x.value === d)?.label ?? d;

/** Catégories proposées (indicatives : la grille officielle sera définie avec les organisateurs). */
export const WEIGHT_CLASSES_KG = [57, 60, 63.5, 67, 71, 75, 81, 86, 91];

export const formatWeight = (kg: number) => `−${formatNumber(kg)} kg`;
export const MIN_WEIGHT_KG = 30;
export const MAX_WEIGHT_KG = 200;

/** « 71 », « 63,5 » ou « 63.5 » → nombre ; `null` si la saisie n'est pas un poids valide. */
export function parseWeight(input: string): number | null {
  const kg = Number(input.trim().replace(",", "."));
  if (!input.trim() || !Number.isFinite(kg) || kg < MIN_WEIGHT_KG || kg > MAX_WEIGHT_KG) return null;
  return Math.round(kg * 10) / 10;
}

/** Écart de poids toléré pour apparier deux combattants (kg), comme côté API. */
export const WEIGHT_TOLERANCE_KG = 2;
export const isNearWeight = (a: number, b: number, tolerance = WEIGHT_TOLERANCE_KG) => Math.abs(a - b) <= tolerance + 1e-9;

export const MAX_TOLERANCE_KG = 20;

/** Écart toléré saisi (« 2 », « 1,5 ») → nombre ; `null` si la saisie n'est pas valide. */
export function parseTolerance(input: string): number | null {
  const kg = Number(input.trim().replace(",", "."));
  if (!input.trim() || !Number.isFinite(kg) || kg < 0 || kg > MAX_TOLERANCE_KG) return null;
  return Math.round(kg * 10) / 10;
}

export const formatWeights = (kgs: number[]) => kgs.map(formatWeight).join(" / ");

export interface ClubSummary {
  id: string;
  name: string;
  city: string;
  postalCode: string;
}

export type Sex = "MALE" | "FEMALE";
export const SEXES: { value: Sex; label: string }[] = [
  { value: "MALE", label: t("Homme") },
  { value: "FEMALE", label: t("Femme") },
];

/** Palmarès d'un combattant dans une discipline. */
export interface DisciplineRecord {
  discipline: Discipline;
  fights: number;
  wins: number;
  /** Parmi les victoires : par KO et par TKO. */
  koWins: number;
  tkoWins: number;
  losses: number;
}

export interface Fighter {
  id: string;
  firstName: string;
  lastInitial: string;
  club: ClubSummary;
  sex: Sex;
  /** Discipline recherchée (ou principale) et son palmarès : `fights`, `wins` (dont `koWins`, `tkoWins`), `losses`. */
  discipline: Discipline;
  weightClassesKg: number[];
  age: number;
  heightCm: number | null;
  /** Années de pratique de la boxe (null pour les fiches créées avant ce champ). */
  boxingYears: number | null;
  fights: number;
  wins: number;
  koWins: number;
  tkoWins: number;
  losses: number;
  /** Palmarès de chaque discipline pratiquée. */
  records: DisciplineRecord[];
  totalFights: number;
  /** « 2026-12 » */
  availableMonths: string[];
}

/** Un combattant est « disponible » dès qu'il a au moins un mois de disponibilité. */
export const isAvailable = (f: Pick<Fighter, "availableMonths">) => f.availableMonths.length > 0;

/** « −71 / −75 kg » */
export const formatWeightsShort = (kgs: number[]) =>
  `${kgs.map((kg) => `−${String(kg).replace(".", ",")}`).join(" / ")} kg`;

/** Fiche saisie par un club ou par le combattant lui-même (via un lien). */
export interface FighterInput {
  firstName: string;
  lastName: string;
  /** « 1999-09-02 » */
  birthDate: string;
  sex: Sex;
  weightClassesKg: number[];
  heightCm: number | null;
  boxingYears: number;
  records: { discipline: Discipline; fights: number; wins: number; koWins: number; tkoWins: number }[];
}

export const fighterName = (f: Pick<Fighter, "firstName" | "lastInitial">) => `${f.firstName} ${f.lastInitial}.`;
export const fighterInitials = (f: Pick<Fighter, "firstName" | "lastInitial">) => `${f.firstName[0]}${f.lastInitial}`;
/** « 6 ans » ; « — » si non renseigné. */
export const formatBoxingYears = (years: number | null) => (years === null ? "—" : plural(years, "{n} an", "{n} ans"));
export const formatHeight = (cm: number | null) => (cm === null ? "—" : `${(cm / 100).toLocaleString(intlLocale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} m`);
/** « Lyon (69) » */
export const placeOf = (club: ClubSummary) => `${club.city} (${club.postalCode.slice(0, 2)})`;

export const monthName = (key: string) =>
  new Date(Date.UTC(2000, Number(key.slice(5, 7)) - 1, 1)).toLocaleDateString(intlLocale, { month: "long", timeZone: "UTC" });
const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** « Décembre 2026 » */
export const monthLabel = (key: string) => capitalize(`${monthName(key)} ${key.slice(0, 4)}`);

/** Les 12 prochains mois, à partir du mois prochain. */
export function upcomingMonths(count = 12): string[] {
  const now = new Date();
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() + 1 + i, 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  });
}

export type Compatibility = "very" | "ok";
export const compatibilityLabel = (c: Compatibility) => (c === "very" ? t("✓ Très compatible") : t("Compatible"));

export interface SearchCriteria {
  fighterId: string;
  /** Recherche d'un partenaire de sparring plutôt que d'un adversaire. */
  sparring: boolean;
  /** Disciplines recherchées, parmi celles que ton combattant pratique (au moins une). */
  disciplines: Discipline[];
  /** Poids de l'adversaire recherché et écart toléré (kg), tels que saisis. */
  weight: string;
  tolerance: string;
  /** « 2026-12 » ; vide = pas de date. */
  month: string;
  /** Champs facultatifs : chaîne vide = pas de limite. */
  maxFights: string;
  minWins: string;
  maxLosses: string;
}

export interface OpponentResult {
  fighter: Fighter;
  commonWeightKg: number;
  compatibility: Compatibility;
}

export interface SearchResponse {
  fighter: Fighter;
  total: number;
  results: OpponentResult[];
}

export interface OpponentDetail {
  fighter: Fighter;
  opponent: Fighter;
  commonWeightKg: number;
  compatibility: Compatibility;
}

/** Disciplines pratiquées par un combattant, dans l'ordre de la liste DISCIPLINES. */
export const practicedDisciplines = (f: Pick<Fighter, "records">): Discipline[] =>
  DISCIPLINES.map((d) => d.value).filter((d) => f.records.some((r) => r.discipline === d));

export const criteriaForFighter = (fighter: Fighter, month = "", sparring = false): SearchCriteria => ({
  fighterId: fighter.id,
  sparring,
  disciplines: practicedDisciplines(fighter),
  weight: String(fighter.weightClassesKg[0] ?? ""),
  tolerance: String(WEIGHT_TOLERANCE_KG),
  month,
  maxFights: "",
  minWins: "",
  maxLosses: "",
});

/** Poids recherché et écart toléré ; `null` tant que la saisie n'est pas valide (pas de recherche). */
export function searchRange(c: Pick<SearchCriteria, "weight" | "tolerance">) {
  const weight = parseWeight(c.weight);
  const tolerance = parseTolerance(c.tolerance);
  return weight === null || tolerance === null ? null : { weight, tolerance };
}

export function searchQuery(c: SearchCriteria): string {
  const params = new URLSearchParams({ fighterId: c.fighterId, disciplines: c.disciplines.join(",") });
  const range = searchRange(c);
  params.set("weight", String(range?.weight ?? c.weight));
  params.set("tolerance", String(range?.tolerance ?? c.tolerance));
  if (c.month) params.set("month", c.month);
  for (const [key, value] of [["maxFights", c.maxFights], ["minWins", c.minWins], ["maxLosses", c.maxLosses]] as const) {
    if (value.trim()) params.set(key, value.trim());
  }
  return params.toString();
}

export const listOwnFighters = () => api<Fighter[]>("/fighters");
/** Fiche complète d'un de mes combattants (pour la modifier). */
export type FighterDetails = Omit<FighterInput, "boxingYears"> & { id: string; boxingYears: number | null };
export const getOwnFighter = (id: string) => api<FighterDetails>(`/fighters/${id}`);
export const updateFighter = (id: string, input: FighterInput) => api<Fighter>(`/fighters/${id}`, { method: "PUT", body: input });
export const deleteFighter = (id: string) => api<void>(`/fighters/${id}`, { method: "DELETE" });
export const createFighter = (input: FighterInput) => api<Fighter>("/fighters", { method: "POST", body: input });

/** Lien à usage unique pour qu'un combattant remplisse lui-même sa fiche. */
export const createInvite = () => api<{ url: string; expiresAt: string }>("/invites", { method: "POST" });
export const getInvite = (token: string) => api<{ clubName: string }>(`/invites/${encodeURIComponent(token)}`);
export const submitInvite = (token: string, input: FighterInput) =>
  api<{ firstName: string; clubName: string }>(`/invites/${encodeURIComponent(token)}`, {
    method: "POST",
    body: { ...input, consent: true },
  });
export const searchOpponents = (c: SearchCriteria) => api<SearchResponse>(`/opponents?${searchQuery(c)}`);
export const getOpponent = (id: string, c: SearchCriteria) => {
  const range = searchRange(c);
  const params = new URLSearchParams({ fighterId: c.fighterId });
  if (range) {
    params.set("weight", String(range.weight));
    params.set("tolerance", String(range.tolerance));
  }
  return api<OpponentDetail>(`/opponents/${id}?${params}`);
};

export type ProposalStatus = "PENDING" | "ACCEPTED" | "DECLINED";

export interface Proposal {
  id: string;
  status: ProposalStatus;
  sparring: boolean;
  weightClassKg: number;
  desiredMonth: string | null;
  createdAt: string;
  respondedAt: string | null;
  /** Résultat saisi par l'un des deux clubs ; `winner` est du point de vue de la proposition (FROM = qui a proposé). */
  result: { winner: "FROM" | "TO" | "DRAW"; discipline: Discipline; recordedAt: string } | null;
  /** Réclamation ouverte contre le résultat : `mine` = venue de mon club, `theirs` = venue de l'autre. */
  claim: { mine: boolean; theirs: boolean } | null;
  direction: "received" | "sent";
  /** Proposition née d'une annonce : le club du combattant proposé est masqué tant qu'il n'est pas débloqué. */
  clubLocked?: boolean;
  announcementId?: string | null;
  from: Fighter;
  to: Fighter;
}

export interface ContactInfo {
  proposal: Proposal;
  club: ClubSummary;
  contact: { whatsapp: string | null; email: string | null; phone: string | null };
  confirmation: { mine: boolean; theirs: boolean };
}

export const createProposal = (body: { fromFighterId: string; toFighterId: string; weightClassKg: number; desiredMonth?: string; sparring?: boolean }) =>
  api<Proposal>("/proposals", { method: "POST", body });
export const listProposals = (box: "received" | "sent") => api<Proposal[]>(`/proposals?box=${box}`);
export const acceptProposal = (id: string) => api<Proposal>(`/proposals/${id}/accept`, { method: "POST" });
export const declineProposal = (id: string) => api<Proposal>(`/proposals/${id}/decline`, { method: "POST" });
export const getContact = (id: string) => api<ContactInfo>(`/proposals/${id}/contact`);
export const confirmProposal = (id: string) => api<ContactInfo>(`/proposals/${id}/confirm`, { method: "POST" });
export const recordResult = (id: string, body: { winner: "FROM" | "TO" | "DRAW"; discipline: Discipline }) =>
  api<Proposal>(`/proposals/${id}/result`, { method: "POST", body });
export const claimResult = (id: string, message: string) =>
  api<Proposal>(`/proposals/${id}/claim`, { method: "POST", body: { message } });

/** Ton combattant et l'adversaire d'une proposition, selon qu'elle est reçue ou envoyée. */
export const sidesOf = (p: Proposal) =>
  p.direction === "received" ? { mine: p.to, other: p.from } : { mine: p.from, other: p.to };

export function relativeTime(iso: string, now = Date.now()): string {
  const minutes = Math.max(0, Math.round((now - new Date(iso).getTime()) / 60000));
  if (minutes < 60) return minutes < 2 ? t("À l'instant") : t("Il y a {minutes} min", { minutes });
  const hours = Math.round(minutes / 60);
  if (hours < 24) return t("Il y a {hours} h", { hours });
  const days = Math.round(hours / 24);
  return days === 1 ? t("Hier") : t("Il y a {days} j", { days });
}
