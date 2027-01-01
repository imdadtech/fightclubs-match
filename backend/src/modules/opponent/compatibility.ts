import type { Fighter, FighterRecord } from "../../generated/prisma/client.js";
import type { Discipline } from "../../generated/prisma/enums.js";
import { primaryRecord } from "../fighter/fighter.dto.js";

export type Compatibility = "very" | "ok";

type Comparable = Pick<Fighter, "weightClassesKg"> & { records: Pick<FighterRecord, "discipline" | "fights">[] };

/** Écart de poids toléré entre deux combattants (kg) : ±2 kg. */
export const WEIGHT_TOLERANCE_KG = 2;

/** Deux poids sont appariables s'ils diffèrent d'au plus la tolérance (marge pour les flottants). */
export const isNearWeight = (a: number, b: number, tolerance = WEIGHT_TOLERANCE_KG) => Math.abs(a - b) <= tolerance + 1e-9;

/** Poids recherché et écart toléré saisis par le club (kg). */
export type WeightSearch = { weight: number; tolerance: number };

/**
 * Tous les poids (au dixième de kg, comme la saisie) à moins de la tolérance d'un des poids donnés : permet de
 * chercher avec `hasSome` en base, qui ne sait pas comparer par plage.
 */
export function weightsNear(weights: number[], tolerance = WEIGHT_TOLERANCE_KG): number[] {
  const steps = Math.round(tolerance * 10);
  const out = new Set<number>();
  for (const w of weights) for (let i = -steps; i <= steps; i++) out.add(Math.round(w * 10 + i) / 10);
  return [...out];
}

/** Discipline commune aux deux combattants (celle où ton combattant a le plus combattu), s'il y en a une. */
export function sharedDiscipline(own: Comparable, opponent: Comparable): Discipline | undefined {
  return [...own.records]
    .sort((a, b) => b.fights - a.fights)
    .find((r) => opponent.records.some((o) => o.discipline === r.discipline))?.discipline;
}

/**
 * Poids commun (à ±2 kg près) et niveau de compatibilité entre ton combattant et un adversaire.
 * Très compatible : un poids à ±2 kg et une expérience proche (écart de 4 combats au plus)
 * dans la discipline comparée.
 */
export function compare(own: Comparable, opponent: Comparable, discipline: Discipline | undefined, searched?: number[]) {
  const shared = opponent.weightClassesKg.filter((w) => own.weightClassesKg.some((o) => isNearWeight(o, w)));
  const inSearch = opponent.weightClassesKg.filter((w) => !searched || searched.some((s) => isNearWeight(s, w)));
  const commonWeightKg = Math.min(...(shared.length ? shared : inSearch.length ? inSearch : opponent.weightClassesKg));
  const gap = fightsGap(own, opponent, discipline);
  const compatibility: Compatibility = shared.length > 0 && gap <= 4 ? "very" : "ok";
  return { commonWeightKg, compatibility, gap };
}

const fightsGap = (own: Comparable, opponent: Comparable, discipline: Discipline | undefined) =>
  Math.abs(primaryRecord(own.records, discipline).fights - primaryRecord(opponent.records, discipline).fights);

/**
 * Comme `compare`, mais par rapport au poids recherché : retient le poids de l'adversaire le plus proche de celui-ci.
 * Très compatible : ce poids est dans l'écart toléré et l'expérience est proche (écart de 4 combats au plus).
 */
export function compareToSearch(own: Comparable, opponent: Comparable, discipline: Discipline | undefined, search: WeightSearch) {
  const distance = (w: number) => Math.abs(w - search.weight);
  const commonWeightKg = [...opponent.weightClassesKg].sort((a, b) => distance(a) - distance(b))[0];
  const gap = fightsGap(own, opponent, discipline);
  const compatibility: Compatibility = isNearWeight(commonWeightKg, search.weight, search.tolerance) && gap <= 4 ? "very" : "ok";
  return { commonWeightKg, compatibility, gap };
}
