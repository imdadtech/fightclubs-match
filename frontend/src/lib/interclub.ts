import { api } from "./api";
import { SEXES } from "./fighters";
import type { Sex } from "./fighters";

export type AgeCategory = "POUSSIN" | "BENJAMIN" | "MINIME" | "CADET" | "JUNIOR" | "SENIOR";
export const AGE_CATEGORIES: { value: AgeCategory; label: string }[] = [
  { value: "POUSSIN", label: "Poussin(e)" },
  { value: "BENJAMIN", label: "Benjamin(e)" },
  { value: "MINIME", label: "Minime" },
  { value: "CADET", label: "Cadet(te)" },
  { value: "JUNIOR", label: "Junior" },
  { value: "SENIOR", label: "Senior" },
];
export const categoryLabel = (c: AgeCategory) => AGE_CATEGORIES.find((x) => x.value === c)?.label ?? c;

/** Teinte de la pastille de catégorie : Poussin(e), Benjamin(e), Minime et Cadet(te) en ruban jaune, Junior en bleu, Senior en rouge. */
export const categoryTone = (c: AgeCategory) => (c === "JUNIOR" ? ("blue" as const) : c === "SENIOR" ? ("red" as const) : ("tape" as const));

export type Compatibility = "very" | "check" | "out" | "sex";

export interface Gap {
  level: Compatibility;
  weightGapKg: number;
  fightGap: number;
  /** Débutant face à un boxeur expérimenté. */
  experienceAlert: boolean;
}

export interface InterclubClub {
  id: string;
  /** Club FightClubs ; nul pour un club saisi à la main. */
  clubId: string | null;
  name: string;
  boxerCount: number;
}

export interface InterclubSummary {
  id: string;
  name: string;
  date: string;
  maxWeightGapKg: number;
  clubs: InterclubClub[];
  sparringCount: number;
}

export interface Boxer {
  id: string;
  firstName: string;
  lastName: string;
  /** Nul pour un boxeur saisi avant ce champ : à renseigner pour qu'il soit proposé. */
  sex: Sex | null;
  ageCategory: AgeCategory;
  weightKg: number;
  fights: number;
  note: string | null;
  origin: "FIGHTCLUBS" | "MANUAL";
  /** Id du club participant (pas du club FightClubs). */
  clubId: string;
  clubName: string;
}

export interface InterclubDetail extends Omit<InterclubSummary, "sparringCount"> {
  boxers: Boxer[];
}

export interface Sparring {
  id: string;
  /** Numéro dans le programme ; nul tant que le sparring n'est pas validé. */
  number: number | null;
  validated: boolean;
  coachChoice: boolean;
  boxerA: Boxer;
  boxerB: Boxer;
  compatibility: Gap;
}

export interface SparringList {
  thresholds: { maxWeightGapKg: number };
  sparrings: Sparring[];
  unmatched: Boxer[];
}

/**
 * `CURRENT` : adversaire du sparring modifié ; `PAIRED` : déjà opposé au boxeur (non sélectionnable) ;
 * `BUSY` : déjà dans d'autres sparrings, il peut en faire un de plus.
 */
export type CandidateStatus = "FREE" | "CURRENT" | "PAIRED" | "BUSY";

export interface Candidate {
  boxer: Boxer;
  compatibility: Gap;
  status: CandidateStatus;
  /** Nombre de sparrings (proposés ou validés) où il figure déjà. */
  sparringCount: number;
}

export interface GuestClub {
  id: string;
  name: string;
  city: string;
}

export type GuestInput = { clubId: string } | { name: string };

export interface InterclubInput {
  name: string;
  date: string;
  maxWeightGapKg: number;
  guests: GuestInput[];
}

/** Modification : les clubs déjà invités restent, `addGuests` en ajoute. */
export type InterclubChanges = Omit<InterclubInput, "guests"> & { addGuests: GuestInput[] };

export interface BoxerInput {
  participantId: string;
  firstName: string;
  lastName: string;
  sex: Sex;
  ageCategory: AgeCategory;
  weightKg: number;
  fights: number;
  note?: string;
}

export const listInterclubs = () => api<InterclubSummary[]>("/interclubs");
export const searchClubs = (q = "") => api<GuestClub[]>(`/interclubs/clubs?q=${encodeURIComponent(q)}`);
export const createInterclub = (input: InterclubInput) => api<{ id: string }>("/interclubs", { method: "POST", body: input });
export const getInterclub = (id: string) => api<InterclubDetail>(`/interclubs/${id}`);
export const updateInterclub = (id: string, changes: InterclubChanges) => api<void>(`/interclubs/${id}`, { method: "PATCH", body: changes });
export const deleteInterclub = (id: string) => api<void>(`/interclubs/${id}`, { method: "DELETE" });
export const addBoxer = (id: string, input: BoxerInput) => api<Boxer>(`/interclubs/${id}/boxers`, { method: "POST", body: input });
export const updateBoxer = (id: string, boxerId: string, changes: { weightKg: number; ageCategory: AgeCategory; sex?: Sex }) =>
  api<Boxer>(`/interclubs/${id}/boxers/${boxerId}`, { method: "PATCH", body: changes });
export const deleteBoxer = (id: string, boxerId: string) => api<void>(`/interclubs/${id}/boxers/${boxerId}`, { method: "DELETE" });
export const getSparrings = (id: string) => api<SparringList>(`/interclubs/${id}/sparrings`);
export const refreshSparrings = (id: string) => api<SparringList>(`/interclubs/${id}/sparrings/refresh`, { method: "POST" });
export const updateSparring = (id: string, sparringId: string, body: { validated?: boolean; opponentId?: string }) =>
  api<SparringList>(`/interclubs/${id}/sparrings/${sparringId}`, { method: "PATCH", body });
export const createSparring = (id: string, boxerAId: string, boxerBId: string) =>
  api<SparringList>(`/interclubs/${id}/sparrings`, { method: "POST", body: { boxerAId, boxerBId } });
export interface Candidates {
  subject: Boxer;
  candidates: Candidate[];
}
export const getCandidates = (id: string, sparringId: string) => api<Candidates>(`/interclubs/${id}/sparrings/${sparringId}/candidates`);
export const getBoxerCandidates = (id: string, boxerId: string) => api<Candidates>(`/interclubs/${id}/boxers/${boxerId}/candidates`);

// --- Formatage -------------------------------------------------------------------------------------------------

const num = (n: number) => String(n).replace(".", ",");
export const formatKg = (kg: number) => `${num(kg)} kg`;
export const formatFights = (n: number) => `${n} combat${n > 1 ? "s" : ""}`;
export const fullName = (b: Pick<Boxer, "firstName" | "lastName">) => `${b.firstName} ${b.lastName}`;
export const sexLabel = (sex: Sex | null) => SEXES.find((s) => s.value === sex)?.label ?? "Sexe à renseigner";
export const formatGap = (g: Gap) => `Écart ${formatKg(g.weightGapKg)} · ${formatFights(g.fightGap)}`;

const NOISE = new Set(["boxing", "club", "fight", "academy", "team", "gym", "fighting", "de", "du", "la", "le", "des"]);
/** « Boxing Club Belleville » → « Belleville » ; garde le nom entier s'il ne reste rien. */
export function shortClubName(name: string) {
  const kept = name.split(/\s+/).filter((w) => !NOISE.has(w.toLowerCase()));
  return kept.length > 0 ? kept.join(" ") : name;
}

export function formatDate(iso: string, withYear = true) {
  return new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", ...(withYear && { year: "numeric" }), timeZone: "UTC" }).format(
    new Date(`${iso}T00:00:00Z`),
  );
}

/** Texte du programme (partage) : un sparring par ligne. */
export function programmeText(interclub: { name: string; date: string }, sparrings: Sparring[]) {
  const side = (b: Boxer) => `${fullName(b)} (${shortClubName(b.clubName)}, ${formatKg(b.weightKg)}, ${formatFights(b.fights)})`;
  const lines = sparrings.map((s) => `${s.number}. ${side(s.boxerA)} vs ${side(s.boxerB)}`);
  return [`${interclub.name} · ${formatDate(interclub.date)}`, ...lines].join("\n");
}

/** « A », « A et B », « A, B et C ». */
export function joinNames(names: string[]) {
  return names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} et ${names[names.length - 1]}`;
}
