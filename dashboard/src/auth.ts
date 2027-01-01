import { initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import type { NextFunction, Request, Response } from "express";
import { config } from "./config.js";

initializeApp({ projectId: config.GOOGLE_CLOUD_PROJECT });

/** Jeton Firebase (connexion Google) d'une adresse vérifiée et autorisée, sinon 401 ou 403. */
export async function requireAllowedUser(req: Request, res: Response, next: NextFunction) {
  const token = req.get("Authorization")?.match(/^Bearer (.+)$/)?.[1];
  if (!token) {
    res.status(401).json({ error: "unauthenticated" });
    return;
  }
  const user = await getAuth()
    .verifyIdToken(token)
    .catch(() => null);
  if (!user) {
    res.status(401).json({ error: "unauthenticated" });
    return;
  }
  if (!user.email_verified || !config.allowedEmails.has(user.email?.toLowerCase() ?? "")) {
    res.status(403).json({ error: "forbidden" });
    return;
  }
  next();
}
