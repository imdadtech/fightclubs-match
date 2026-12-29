import { z } from "zod";
import { Sex } from "../../generated/prisma/enums.js";

const name = z.string().trim().min(1, "Champ obligatoire.").max(80);

/** Club invité : un club FightClubs (par son id) ou un club hors FightClubs (saisie du nom). */
const guest = z.union([z.object({ clubId: z.uuid() }), z.object({ name })]);

export const createInterclubSchema = z.object({
  name,
  date: z.iso.date("Date invalide."),
  maxWeightGapKg: z.number().min(0).max(50),
  maxAgeCategoryGap: z.number().int().min(0).max(5).default(0),
  guests: z.array(guest).min(1, "Invite au moins un club.").max(10),
  // Faux quand le club organise sans faire combattre ses boxeurs.
  includeOwnClub: z.boolean().default(true),
});

/**
 * Modification après création : les clubs déjà invités restent, on peut seulement en ajouter. L'organisateur peut se
 * retirer ou revenir (`includeOwnClub` absent : inchangé).
 */
export const updateInterclubSchema = createInterclubSchema.omit({ guests: true, includeOwnClub: true }).extend({
  includeOwnClub: z.boolean().optional(),
  addGuests: z.array(guest).max(10).default([]),
});

export const createBoxerSchema = z.object({
  participantId: z.uuid(),
  firstName: z.string().trim().min(1, "Champ obligatoire.").max(60),
  lastName: z.string().trim().min(1, "Champ obligatoire.").max(60),
  sex: z.enum(Sex),
  age: z.number().int().min(4).max(60),
  weightKg: z.number().positive().max(200),
  fights: z.number().int().min(0).max(500),
  note: z.string().trim().max(300).nullish(),
});

export const updateBoxerSchema = z
  .object({ weightKg: z.number().positive().max(200).optional(), sex: z.enum(Sex).optional() })
  .refine((v) => Object.values(v).some((x) => x !== undefined), "Rien à modifier.");

export const updateSparringSchema = z
  .object({ validated: z.boolean().optional(), opponentId: z.uuid().optional() })
  .refine((v) => v.validated !== undefined || v.opponentId !== undefined, "Rien à modifier.");

export const createSparringSchema = z
  .object({ boxerAId: z.uuid(), boxerBId: z.uuid() })
  .refine((v) => v.boxerAId !== v.boxerBId, "Choisis deux boxeurs différents.");

export const validateSparringsSchema = z.object({ ids: z.array(z.uuid()).min(1).max(500) });

export const searchClubsSchema = z.object({ q: z.string().trim().max(80).optional() });
