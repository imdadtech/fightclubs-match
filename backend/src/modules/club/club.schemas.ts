import { z } from "zod";
import { Discipline, Federation } from "../../generated/prisma/enums.js";

const PHONE_CHARS = /^\+?[\d\s.\-()]+$/;

const phone = z
  .string()
  .trim()
  .refine((v) => {
    const digits = v.replace(/\D/g, "").length;
    return PHONE_CHARS.test(v) && digits >= 9 && digits <= 15;
  }, "Numéro de téléphone invalide.");

/** Informations du club modifiables après l'inscription (l'e-mail de connexion et le mot de passe n'en font pas partie). */
export const clubUpdateSchema = z
  .object({
    name: z.string().trim().min(2).max(80),
    city: z.string().trim().min(1),
    postalCode: z.string().regex(/^\d{5}$/, "Le code postal doit contenir 5 chiffres."),
    disciplines: z.array(z.enum(Discipline)).min(1),
    federations: z.array(z.enum(Federation)).min(1),
    contactFirstName: z.string().trim().min(1),
    contactLastName: z.string().trim().min(1),
    contactPhone: phone.nullable(),
    phoneHasWhatsapp: z.boolean(),
    shareEmail: z.boolean(),
    sharePhone: z.boolean(),
  })
  .superRefine((c, ctx) => {
    const issue = (path: string, message: string) => ctx.addIssue({ code: "custom", path: [path], message });
    if (c.phoneHasWhatsapp && !c.contactPhone) issue("phoneHasWhatsapp", "WhatsApp nécessite un numéro de téléphone.");
    if (c.sharePhone && !c.contactPhone) issue("sharePhone", "Le canal téléphone nécessite un numéro.");
    if (!c.shareEmail && !c.sharePhone) issue("shareEmail", "Au moins un moyen de contact doit être actif.");
  });
