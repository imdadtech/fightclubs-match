import { z } from "zod";
import { Discipline } from "../../generated/prisma/enums.js";

export const createProposalSchema = z.object({
  fromFighterId: z.uuid(),
  toFighterId: z.uuid(),
  weightClassKg: z.number().positive(),
  desiredMonth: z.string().regex(/^\d{4}-\d{2}$/).optional(),
  sparring: z.boolean().default(false),
});

export const listProposalsQuerySchema = z.object({ box: z.enum(["received", "sent"]).default("received") });

/** `winner` est exprimé du point de vue de la proposition : FROM = le combattant qui a proposé, TO = le destinataire. */
export const proposalResultSchema = z.object({
  winner: z.enum(["FROM", "TO", "DRAW"]),
  discipline: z.enum(Discipline),
});

export const resultClaimSchema = z.object({
  message: z.string().trim().min(10, "Explique l'erreur en quelques mots.").max(1000),
});
