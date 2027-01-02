import { z } from "zod";
import { Sex } from "../../generated/prisma/enums.js";

const yearsAgo = (years: number) => {
  const d = new Date();
  d.setUTCFullYear(d.getUTCFullYear() - years);
  return d.toISOString().slice(0, 10);
};

// Mêmes bornes d'âge que pour un boxeur saisi à la main : 4 à 60 ans.
const birthDate = z.iso.date("Date invalide.").refine((d) => d <= yearsAgo(4) && d >= yearsAgo(61), "Date de naissance invalide.");

/** Un compétiteur (sa fiche suffit) ou un adhérent loisir (infos demandées la première fois). */
const pick = z.union([
  z.object({ fighterId: z.uuid() }),
  z.object({ memberId: z.uuid(), sex: z.enum(Sex).optional(), birthDate: birthDate.optional(), weightKg: z.number().positive().max(200).optional() }),
]);

export const selectionSchema = z.object({ boxers: z.array(pick).min(1, "Choisis au moins un boxeur.").max(200) });
