import { z } from "zod";
import { Discipline } from "../../generated/prisma/enums.js";

const disciplines = z.array(z.enum(Discipline)).min(1, "Choisis au moins une discipline.").max(Object.values(Discipline).length);

export const callInputSchema = z.object({
  date: z.iso.date("Date invalide."),
  place: z.string().trim().min(1, "Indique le lieu de l'interclub.").max(80),
  disciplines,
  message: z.string().trim().max(1000).default(""),
});

/** « A,B » → ["A", "B"]. */
export const reachQuerySchema = z.object({ disciplines: z.string().transform((v) => v.split(",")).pipe(disciplines) });

/** `interclubId` : interclub auquel ajouter le club accepté (facultatif). */
export const acceptSchema = z.object({ interclubId: z.uuid().nullish() });
