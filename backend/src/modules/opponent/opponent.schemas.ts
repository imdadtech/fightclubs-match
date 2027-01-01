import { z } from "zod";
import { Discipline } from "../../generated/prisma/enums.js";

/** Champ numérique facultatif : absent ou vide = pas de limite. */
const optionalInt = z.preprocess(
  (v) => (v === "" || v === undefined ? undefined : v),
  z.coerce.number().int().min(0).optional(),
);

/** Poids recherché, au dixième de kg comme les fiches. */
const weight = z.coerce.number().min(30).max(200).transform((v) => Math.round(v * 10) / 10);
/** Écart toléré autour du poids recherché (kg). */
const tolerance = z.coerce.number().min(0).max(20).transform((v) => Math.round(v * 10) / 10);

export const searchQuerySchema = z
  .object({
    fighterId: z.uuid(),
    /** Disciplines séparées par des virgules : « BOXE_ANGLAISE,K1 ». Toutes doivent être pratiquées par ton combattant. */
    disciplines: z
      .string()
      .transform((v) => [...new Set(v.split(","))])
      .pipe(z.array(z.enum(Discipline)).min(1)),
    weight,
    tolerance,
    /** Mois souhaité, « 2026-12 ». */
    month: z.preprocess((v) => (v === "" ? undefined : v), z.string().regex(/^\d{4}-\d{2}$/).optional()),
    maxFights: optionalInt,
    minWins: optionalInt,
    maxLosses: optionalInt,
  });

/** Sans poids recherché (fiche ouverte hors recherche), la comparaison se fait avec les poids de ton combattant. */
export const detailQuerySchema = z.object({ fighterId: z.uuid(), weight: weight.optional(), tolerance: tolerance.optional() });
