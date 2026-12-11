import type { Request, Response } from "express";
import { prisma } from "../../db/prisma.js";

/** Informations du club connecté, telles que saisies à l'inscription. */
export async function getMyClub(req: Request, res: Response) {
  const club = await prisma.club.findUnique({
    where: { id: req.clubId },
    select: {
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
    },
  });
  if (!club) return res.status(404).json({ error: "club_not_found" });
  res.json({ ...club, email: req.user!.email });
}
