import type { Request, Response } from "express";
import { z } from "zod";
import { prisma } from "../../db/prisma.js";
import { registerTokenSchema } from "./notification.schemas.js";

/** Enregistre (ou remplace) le jeton FCM de l'utilisateur connecté. */
export async function registerToken(req: Request, res: Response) {
  const parsed = registerTokenSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "validation", issues: z.flattenError(parsed.error) });
  const userId = req.user!.id;
  const { fcmToken } = parsed.data;

  // Un appareil = un compte : si le jeton était rattaché à un autre compte (déconnexion/reconnexion), on le retire.
  await prisma.$transaction([
    prisma.userAppData.deleteMany({ where: { fcmToken, userId: { not: userId } } }),
    prisma.userAppData.upsert({ where: { userId }, create: { userId, fcmToken }, update: { fcmToken } }),
  ]);
  res.status(204).end();
}

/** Supprime le jeton (déconnexion, notifications désactivées). */
export async function unregisterToken(req: Request, res: Response) {
  await prisma.userAppData.deleteMany({ where: { userId: req.user!.id } });
  res.status(204).end();
}
