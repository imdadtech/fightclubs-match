import { z } from "zod";
import { Discipline, EventType } from "../../generated/prisma/enums.js";

const isHttpUrl = (value: string) => {
  try {
    return ["http:", "https:"].includes(new URL(value).protocol);
  } catch {
    return false;
  }
};

export const eventInputSchema = z.object({
  title: z.string().trim().min(1, "Donne un titre à l'événement.").max(100),
  type: z.enum(EventType),
  disciplines: z.array(z.enum(Discipline)).min(1, "Choisis au moins une discipline.").max(Object.values(Discipline).length),
  eventDate: z.iso.date("Date invalide."),
  place: z.string().trim().min(1, "Indique le lieu de l'événement.").max(120),
  description: z.string().trim().max(2000).default(""),
  // Lien d'inscription ou d'information : facultatif, http(s) uniquement
  link: z
    .string()
    .trim()
    .max(300)
    .nullish()
    .transform((v) => v || null)
    .refine((v) => v === null || isHttpUrl(v), "Le lien doit commencer par http:// ou https://."),
});

export type EventInput = z.infer<typeof eventInputSchema>;

/** Événements affichés sur la page d'accueil, à compter une fois. */
export const impressionsSchema = z.object({ ids: z.array(z.string().min(1).max(64)).min(1).max(50) });
