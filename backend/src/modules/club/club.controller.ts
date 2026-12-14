import type { Request, Response } from "express";
import { z } from "zod";
import { prisma } from "../../db/prisma.js";
import { clubUpdateSchema } from "./club.schemas.js";

const clubSelect = {
  name: true,
  city: true,
  postalCode: true,
  disciplines: true,
  federations: true,
  contactFirstName: true,
  contactLastName: true,
  contactPhone: true,
  phoneHasWhatsapp: true,
  shareEmail: true,
  sharePhone: true,
} as const;

/** Informations du club connecté, telles que saisies à l'inscription. */
export async function getMyClub(req: Request, res: Response) {
  const club = await prisma.club.findUnique({
    where: { id: req.clubId },
    select: clubSelect,
  });
  if (!club) return res.status(404).json({ error: "club_not_found" });
  res.json({ ...club, email: req.user!.email });
}

/** Le club connecté modifie ses informations (le consentement au partage donné à l'inscription reste valable). */
export async function updateMyClub(req: Request, res: Response) {
  const parsed = clubUpdateSchema.safeParse(req.body);
  if (!parsed.success)
    return res
      .status(400)
      .json({ error: "validation", issues: z.flattenError(parsed.error) });
  const club = await prisma.club.update({
    where: { id: req.clubId },
    data: parsed.data,
    select: clubSelect,
  });
  res.json({ ...club, email: req.user!.email });
}
