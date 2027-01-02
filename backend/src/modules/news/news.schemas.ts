import { z } from "zod";
import { Discipline, NewsCategory } from "../../generated/prisma/enums.js";

const isHttpUrl = (value: string) => {
  try {
    return ["http:", "https:"].includes(new URL(value).protocol);
  } catch {
    return false;
  }
};

export const newsInputSchema = z.object({
  title: z.string().trim().min(1, "Donne un titre à l'information.").max(100),
  summary: z.string().trim().min(1, "Résume l'information en une ou deux phrases.").max(240),
  body: z.string().trim().min(1, "Écris le détail de l'information.").max(5000),
  category: z.enum(NewsCategory),
  disciplines: z.array(z.enum(Discipline)).max(Object.values(Discipline).length).default([]),
  // Lien vers la source : facultatif, http(s) uniquement
  link: z
    .string()
    .trim()
    .max(300)
    .nullish()
    .transform((v) => v || null)
    .refine((v) => v === null || isHttpUrl(v), "Le lien doit commencer par http:// ou https://."),
});

export type NewsInput = z.infer<typeof newsInputSchema>;

/** « A,B » → ["A", "B"] ; vide ou absent → []. */
const list = <T extends z.ZodType>(item: T) =>
  z.preprocess((v) => (typeof v === "string" ? v.split(",").filter(Boolean) : []), z.array(item));

export const newsQuerySchema = z.object({
  category: list(z.enum(NewsCategory)),
  discipline: list(z.enum(Discipline)),
  // Les seules informations du club connecté
  mine: z.literal("1").optional(),
  page: z.coerce.number().int().min(1).max(1000).default(1),
});

export const moderationSchema = z
  .object({ pinned: z.boolean().optional(), hidden: z.boolean().optional() })
  .refine((v) => v.pinned !== undefined || v.hidden !== undefined);
