import { z } from "zod";
import { Discipline } from "../../generated/prisma/enums.js";

/** Champ numérique facultatif : absent ou vide = pas de limite. */
const optionalInt = z.preprocess(
  (v) => (v === "" || v === undefined ? undefined : v),
  z.coerce.number().int().min(0).optional(),
);

export const searchQuerySchema = z
  .object({
    fighterId: z.uuid(),
    /** Disciplines séparées par des virgules : « BOXE_ANGLAISE,K1 ». Toutes doivent être pratiquées par ton combattant. */
    disciplines: z
      .string()
      .transform((v) => [...new Set(v.split(","))])
      .pipe(z.array(z.enum(Discipline)).min(1)),
    /** Catégories de poids séparées par des virgules : « 71,75 ». */
    weights: z
      .string()
      .transform((v) => v.split(",").map(Number))
      .pipe(z.array(z.number().positive()).min(1)),
    /** Mois souhaité, « 2026-12 ». */
    month: z.preprocess((v) => (v === "" ? undefined : v), z.string().regex(/^\d{4}-\d{2}$/).optional()),
    maxFights: optionalInt,
    minWins: optionalInt,
    maxLosses: optionalInt,
  });

export const detailQuerySchema = z.object({ fighterId: z.uuid() });
