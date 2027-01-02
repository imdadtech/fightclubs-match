import { z } from "zod";
import { AnnouncementKind, Discipline } from "../../generated/prisma/enums.js";

/** Nombre facultatif : absent, nul ou vide = pas de limite. */
const optionalCount = z.preprocess((v) => (v === "" || v === null ? undefined : v), z.coerce.number().int().min(0).max(500).optional());

/** Critères de l'adversaire recherché : ils déterminent les clubs compatibles. */
const criteria = {
  discipline: z.enum(Discipline),
  weightClassKg: z.coerce.number().positive().max(200),
  minFights: optionalCount,
  maxFights: optionalCount,
  minWins: optionalCount,
  maxLosses: optionalCount,
};

const checkRange = (v: { minFights?: number; maxFights?: number }) =>
  v.minFights === undefined || v.maxFights === undefined || v.minFights <= v.maxFights;
const rangeError = { message: "Le minimum de combats dépasse le maximum.", path: ["maxFights"] };

export const reachQuerySchema = z.object(criteria).refine(checkRange, rangeError);

export const announcementInputSchema = z
  .object({
    kind: z.enum(AnnouncementKind),
    sparring: z.boolean().default(false),
    // Obligatoire pour une annonce SEEK (adversaire pour un combattant du club), ignoré pour OFFER (sans combattant)
    fighterId: z.uuid().nullish(),
    ...criteria,
    fightDate: z.iso.date("Date invalide."),
    place: z.string().trim().min(1, "Indique le lieu du combat.").max(80),
    purse: z.string().trim().max(80).nullish(),
    message: z.string().trim().max(1000).default(""),
  })
  .refine(checkRange, rangeError)
  .refine((v) => v.kind === "OFFER" || Boolean(v.fighterId), { message: "Choisis ton combattant.", path: ["fighterId"] });

export type AnnouncementInput = z.infer<typeof announcementInputSchema>;

export const listQuerySchema = z.object({ status: z.enum(["active", "closed"]).default("active") });

export const closeSchema = z.object({ reason: z.enum(["FOUND", "CANCELLED", "OTHER"]) });

export const respondSchema = z.object({ fighterId: z.uuid() });
