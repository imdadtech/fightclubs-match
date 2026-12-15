import type { AgeCategory, Sex } from "../../generated/prisma/enums.js";

export interface Thresholds {
  maxWeightGapKg: number;
  /** Écart toléré entre catégories d'âge voisines (0 = même catégorie). */
  maxAgeCategoryGap: number;
}

export interface MatchBoxer {
  id: string;
  /** Position du club dans l'interclub (0 = organisateur). */
  clubPosition: number;
  participantId: string;
  sex: Sex | null;
  ageCategory: AgeCategory;
  weightKg: number;
  fights: number;
}

/** very : très compatible · check : compatible, à vérifier · out : hors seuils · sex : sexes différents ou inconnus. */
export type Compatibility = "very" | "check" | "out" | "sex";

export interface Gap {
  level: Compatibility;
  weightGapKg: number;
  fightGap: number;
  /** Débutant face à un boxeur expérimenté : à signaler, sans changer le verdict ni exclure la paire. */
  experienceAlert: boolean;
}

/** « Débutant » : au plus le premier nombre de combats ; « expérimenté » : au moins le second. */
const BEGINNER_MAX_FIGHTS = 5;
const EXPERIENCED_MIN_FIGHTS = 15;

const round1 = (n: number) => Math.round(n * 10) / 10;

const AGE_ORDER: AgeCategory[] = ["POUSSIN", "BENJAMIN", "MINIME", "CADET", "JUNIOR", "SENIOR"];

/** Catégories d'âge dont l'écart avec `category` ne dépasse pas `gap` (elle-même comprise). */
export function ageCategoriesWithin(category: AgeCategory, gap: number): AgeCategory[] {
  const i = AGE_ORDER.indexOf(category);
  return AGE_ORDER.filter((_, j) => Math.abs(i - j) <= gap);
}

/** Les deux catégories d'âge sont-elles assez proches pour un mariage ? */
export const ageCompatible = (a: AgeCategory, b: AgeCategory, gap: number) => ageCategoriesWithin(a, gap).includes(b);

/** Même sexe, exigé pour une proposition automatique ; un sexe non renseigné ne permet pas de le garantir. */
const sameSex = (a: { sex: Sex | null }, b: { sex: Sex | null }) => a.sex !== null && a.sex === b.sex;

/**
 * Écarts entre deux boxeurs et verdict (règle détaillée : `docs/regles-mariage-interclub.md`). « sex » si les sexes diffèrent
 * ou sont inconnus ; sinon seul le poids compte : « hors seuils » au-delà de l'écart maximum, « très compatible » à au
 * plus la moitié de cet écart, « à vérifier » entre les deux. L'écart de combats ne change
 * pas le verdict ; seul le cas débutant contre expérimenté lève une alerte.
 */
export function compare(a: MatchBoxer, b: MatchBoxer, t: Thresholds): Gap {
  const weightGapKg = round1(Math.abs(a.weightKg - b.weightKg));
  const fightGap = Math.abs(a.fights - b.fights);
  const within = weightGapKg <= t.maxWeightGapKg;
  const close = weightGapKg <= t.maxWeightGapKg / 2;
  const level: Compatibility = !sameSex(a, b) ? "sex" : !within ? "out" : close ? "very" : "check";
  const experienceAlert = Math.min(a.fights, b.fights) <= BEGINNER_MAX_FIGHTS && Math.max(a.fights, b.fights) >= EXPERIENCED_MIN_FIGHTS;
  return { weightGapKg, fightGap, level, experienceAlert };
}

/**
 * Catégorie d'âge d'un combattant FightClubs : Poussin(e) < 11 ans, Benjamin(e) 11-12, Minime 13-14, Cadet(te) 15-16,
 * Junior 17, Senior 18 et plus. Tranches provisoires (à confirmer avec la fédération) : la catégorie n'est jamais affichée : elle sert
 * uniquement au mariage.
 */
export function categoryFromBirthDate(birthDate: Date, now = new Date()): AgeCategory {
  let age = now.getUTCFullYear() - birthDate.getUTCFullYear();
  const before =
    now.getUTCMonth() < birthDate.getUTCMonth() ||
    (now.getUTCMonth() === birthDate.getUTCMonth() && now.getUTCDate() < birthDate.getUTCDate());
  if (before) age -= 1;
  return categoryFromAge(age);
}

/** Catégorie d'âge pour un âge en années (boxeur saisi à la main). */
export function categoryFromAge(age: number): AgeCategory {
  if (age >= 18) return "SENIOR";
  if (age >= 17) return "JUNIOR";
  if (age >= 15) return "CADET";
  if (age >= 13) return "MINIME";
  if (age >= 11) return "BENJAMIN";
  return "POUSSIN";
}

/**
 * Propose des paires entre clubs différents, de même sexe, de catégories d'âge compatibles (même catégorie, ou voisines selon l'écart toléré) et dans l'écart de poids maximum. Glouton : les paires aux
 * écarts (poids et combats) les plus faibles d'abord ; un boxeur n'est dans qu'une paire proposée (l'entraîneur peut ensuite
 * lui ajouter d'autres adversaires). Retourne `[sujet, adversaire]`, le sujet
 * étant le boxeur du club le plus en amont.
 */
export function proposePairs(boxers: MatchBoxer[], t: Thresholds): [MatchBoxer, MatchBoxer][] {
  const candidates: { a: MatchBoxer; b: MatchBoxer; score: number }[] = [];
  for (let i = 0; i < boxers.length; i++) {
    for (let j = i + 1; j < boxers.length; j++) {
      const x = boxers[i];
      const y = boxers[j];
      if (x.participantId === y.participantId || !ageCompatible(x.ageCategory, y.ageCategory, t.maxAgeCategoryGap)) continue;
      const gap = compare(x, y, t);
      if (gap.level === "out" || gap.level === "sex") continue;
      const [a, b] = x.clubPosition <= y.clubPosition ? [x, y] : [y, x];
      candidates.push({ a, b, score: gap.weightGapKg + gap.fightGap });
    }
  }
  candidates.sort((p, q) => p.score - q.score || p.a.id.localeCompare(q.a.id) || p.b.id.localeCompare(q.b.id));
  const used = new Set<string>();
  const pairs: [MatchBoxer, MatchBoxer][] = [];
  for (const { a, b } of candidates) {
    if (used.has(a.id) || used.has(b.id)) continue;
    used.add(a.id).add(b.id);
    pairs.push([a, b]);
  }
  return pairs;
}
