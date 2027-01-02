import { createHash, randomBytes } from "node:crypto";
import type { CookieOptions, NextFunction, Request, Response } from "express";
import { prisma } from "../../db/prisma.js";
import { isLocale } from "../../lib/i18n.js";

// `__session` : seul cookie que Firebase Hosting transmet à Cloud Run.
export const SESSION_COOKIE = "__session";
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

const isProd = process.env.NODE_ENV === "production";

const cookieOptions: CookieOptions = {
  httpOnly: true,
  // Prod : l'API est servie sur la même origine que le front (rewrite Firebase `/api`), donc `lax` suffit
  // et Safari/iOS (qui bloque les cookies tiers) accepte le cookie.
  sameSite: "lax",
  secure: isProd,
  path: "/",
};

/** Crée la session en base et pose le cookie (le jeton brut n'existe que dans le cookie). */
export async function startSession(res: Response, userId: string) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
  await prisma.session.create({ data: { tokenHash: hashToken(token), userId, expiresAt } });
  res.cookie(SESSION_COOKIE, token, { ...cookieOptions, expires: expiresAt });
}

export async function endSession(req: Request, res: Response) {
  const token = req.cookies?.[SESSION_COOKIE];
  if (typeof token === "string") {
    await prisma.session.deleteMany({ where: { tokenHash: hashToken(token) } });
  }
  res.clearCookie(SESSION_COOKIE, cookieOptions);
}

/** Refuse la requête (401) sans session valide, sinon expose `req.user`. */
export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  try {
    const token = req.cookies?.[SESSION_COOKIE];
    if (typeof token !== "string") {
      res.status(401).json({ error: "unauthenticated" });
      return;
    }
    const session = await prisma.session.findUnique({
      where: { tokenHash: hashToken(token) },
      include: { user: { omit: { passwordHash: true }, include: { club: { select: { id: true, name: true } } } } },
    });
    if (!session || session.expiresAt < new Date()) {
      if (session) await prisma.session.delete({ where: { id: session.id } });
      res.clearCookie(SESSION_COOKIE, cookieOptions);
      res.status(401).json({ error: "unauthenticated" });
      return;
    }
    // La langue choisie sur le site suit le compte : elle sert aux e-mails et notifications.
    const locale = req.get("X-Locale");
    if (isLocale(locale) && locale !== session.user.locale) {
      await prisma.user.update({ where: { id: session.userId }, data: { locale } });
      session.user.locale = locale;
    }
    req.user = session.user;
    next();
  } catch (err) {
    next(err);
  }
}

/** Compte de la session, s'il y en a une valide, pour les routes publiques qui en montrent plus à certains. */
export async function sessionUser(req: Request) {
  const token = req.cookies?.[SESSION_COOKIE];
  if (typeof token !== "string") return undefined;
  const session = await prisma.session.findUnique({
    where: { tokenHash: hashToken(token) },
    include: { user: { select: { clubId: true, isAdmin: true } } },
  });
  return session && session.expiresAt >= new Date() ? session.user : undefined;
}

/** À placer après `requireAuth` : refuse (403) un compte qui n'est pas de l'équipe FightClubs. */
export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (!req.user?.isAdmin) {
    res.status(403).json({ error: "forbidden" });
    return;
  }
  next();
}

/** À placer après `requireAuth` : refuse (403) un compte rattaché à aucun club, sinon expose `req.clubId`. */
export function requireClub(req: Request, res: Response, next: NextFunction) {
  if (!req.user?.clubId) {
    res.status(403).json({ error: "no_club" });
    return;
  }
  req.clubId = req.user.clubId;
  next();
}
