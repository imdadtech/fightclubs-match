import type { AgeCategory } from "../../generated/prisma/enums.js";

export interface Thresholds {
  maxWeightGapKg: number;
  maxFightGap: number;
}

export interface MatchBoxer {
  id: string;
  /** Position du club dans l'interclub (0 = organisateur). */
  clubPosition: number;
  participantId: string;
  ageCategory: AgeCategory;
  weightKg: number;
  fights: number;
}

/** very : très compatible · check : compatible, à vérifier · out : hors seuils. */
export type Compatibility = "very" | "check" | "out";

export interface Gap {
  level: Compatibility;
  weightGapKg: number;
  fightGap: number;
}

const round1 = (n: number) => Math.round(n * 10) / 10;

/**
 * Écarts entre deux boxeurs et verdict. « Très compatible » : écarts d'au plus la moitié des seuils ;
 * « à vérifier » : sous les seuils ; « hors seuils » : au-delà d'un des deux seuils.
 */
export function compare(a: MatchBoxer, b: MatchBoxer, t: Thresholds): Gap {
  const weightGapKg = round1(Math.abs(a.weightKg - b.weightKg));
  const fightGap = Math.abs(a.fights - b.fights);
  const within = weightGapKg <= t.maxWeightGapKg && fightGap <= t.maxFightGap;
  const close = weightGapKg <= t.maxWeightGapKg / 2 && fightGap <= t.maxFightGap / 2;
  return { weightGapKg, fightGap, level: !within ? "out" : close ? "very" : "check" };
}

/** Catégorie d'âge d'un combattant FightClubs : Minime < 15 ans, Cadet(te) 15-16, Junior 17, Senior 18 et plus. */
export function categoryFromBirthDate(birthDate: Date, now = new Date()): AgeCategory {
  let age = now.getUTCFullYear() - birthDate.getUTCFullYear();
  const before =
    now.getUTCMonth() < birthDate.getUTCMonth() ||
    (now.getUTCMonth() === birthDate.getUTCMonth() && now.getUTCDate() < birthDate.getUTCDate());
  if (before) age -= 1;
  if (age >= 18) return "SENIOR";
  if (age >= 17) return "JUNIOR";
  if (age >= 15) return "CADET";
  return "MINIME";
}

/**
 * Propose des paires entre clubs différents, de même catégorie d'âge et sous les seuils. Glouton : les paires aux
 * écarts les plus faibles d'abord ; un boxeur n'est dans qu'une paire. Retourne `[sujet, adversaire]`, le sujet
 * étant le boxeur du club le plus en amont.
 */
export function proposePairs(boxers: MatchBoxer[], t: Thresholds): [MatchBoxer, MatchBoxer][] {
  const candidates: { a: MatchBoxer; b: MatchBoxer; score: number }[] = [];
  for (let i = 0; i < boxers.length; i++) {
    for (let j = i + 1; j < boxers.length; j++) {
      const x = boxers[i];
      const y = boxers[j];
      if (x.participantId === y.participantId || x.ageCategory !== y.ageCategory) continue;
      const gap = compare(x, y, t);
      if (gap.level === "out") continue;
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
