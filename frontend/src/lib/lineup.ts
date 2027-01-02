/** Sélection des boxeurs qu'un club envoie à un interclub : compétiteurs et adhérents loisirs. */
import { api } from "./api";
import type { Sex } from "./fighters";

export interface RosterEntry {
  /** Renseigné pour un compétiteur, sinon `memberId` (loisir). */
  fighterId: string | null;
  memberId: string | null;
  firstName: string;
  lastName: string;
  sex: Sex | null;
  birthDate: string | null;
  weightKg: number | null;
}

export type Pick = { fighterId: string } | { memberId: string; sex?: Sex; birthDate?: string; weightKg?: number };

export interface Invitation {
  participantId: string;
  name: string;
  date: string;
  organizer: string;
  boxerCount: number;
}

export interface Participation {
  interclubId: string;
  name: string;
  date: string;
  organizer: string;
  /** Mon club est l'organisateur. */
  own: boolean;
  open: boolean;
  fighterIds: string[];
  memberIds: string[];
}

export const getRoster = () => api<RosterEntry[]>("/lineups/roster");
export const listInvitations = () => api<Invitation[]>("/lineups");
export const getParticipation = (participantId: string) => api<Participation>(`/lineups/${participantId}`);
export const updateParticipation = (participantId: string, boxers: Pick[]) => api<void>(`/lineups/${participantId}`, { method: "PUT", body: { boxers } });

export const entryId = (e: RosterEntry) => (e.fighterId ?? e.memberId)!;

/** Saisie des infos manquantes d'un loisir (poids en texte : « 63,5 »). */
export interface Details {
  sex: Sex | null;
  birthDate: string;
  weight: string;
}

export const detailsOf = (e: RosterEntry): Details => ({ sex: e.sex, birthDate: e.birthDate ?? "", weight: e.weightKg ? String(e.weightKg).replace(".", ",") : "" });

const parseWeight = (v: string) => Number(v.trim().replace(",", "."));

export const isComplete = (d: Details) => Boolean(d.sex && d.birthDate && parseWeight(d.weight) > 0 && parseWeight(d.weight) <= 200);

/** Les boxeurs cochés au format de l'API, ou les ids des loisirs dont il manque des infos. */
export function toPicks(roster: RosterEntry[], checked: Set<string>, details: Record<string, Details>): { boxers: Pick[] } | { incomplete: string[] } {
  const chosen = roster.filter((e) => checked.has(entryId(e)));
  const incomplete = chosen.filter((e) => e.memberId && !isComplete(details[entryId(e)] ?? detailsOf(e))).map(entryId);
  if (incomplete.length > 0) return { incomplete };
  return {
    boxers: chosen.map((e) => {
      if (e.fighterId) return { fighterId: e.fighterId };
      const d = details[entryId(e)] ?? detailsOf(e);
      return { memberId: e.memberId!, sex: d.sex!, birthDate: d.birthDate, weightKg: parseWeight(d.weight) };
    }),
  };
}
