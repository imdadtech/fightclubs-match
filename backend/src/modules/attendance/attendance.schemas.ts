import { z } from "zod";

// Demain (UTC) est accepté : selon le fuseau du coach, sa date du jour peut être en avance.
const date = z.iso.date("Date invalide.").refine((d) => d <= new Date(Date.now() + 86_400_000).toISOString().slice(0, 10), "La séance ne peut pas être dans le futur.");
const startTime = z.union([z.literal(""), z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Heure invalide.")]).default("");

export const sheetQuerySchema = z.object({ date, startTime });

export const sheetSchema = z.object({
  date,
  startTime,
  entries: z
    .array(z.object({ memberId: z.uuid(), present: z.boolean(), absenceReason: z.string().trim().max(200).optional() }))
    .min(1, "Aucun adhérent à appeler.")
    .max(500)
    .refine((es) => new Set(es.map((e) => e.memberId)).size === es.length, "Un adhérent apparaît deux fois."),
});

export const statsQuerySchema = z.object({ from: z.iso.date().optional() });
