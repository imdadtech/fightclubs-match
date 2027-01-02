/**
 * Limitation du nombre de requêtes. Les compteurs sont en mémoire : chaque instance Cloud Run a les siens, et ils
 * repartent de zéro au redéploiement.
 */
import { isIP } from "node:net";
import type { Request } from "express";
import { ipKeyGenerator, rateLimit } from "express-rate-limit";
import type { Options } from "express-rate-limit";

/**
 * IP du client. Derrière Firebase Hosting, `req.ip` est celle du proxy : la vraie est dans `Fastly-Client-IP`. Un
 * appel direct à l'API peut falsifier cet en-tête, d'où la limite par e-mail en plus sur la connexion.
 */
function clientIp(req: Request) {
  const forwarded = req.get("Fastly-Client-IP");
  return ipKeyGenerator(forwarded && isIP(forwarded) ? forwarded : (req.ip ?? "unknown"));
}

const minutes = (n: number) => n * 60_000;

const limiter = (options: Partial<Options>) =>
  rateLimit({
    standardHeaders: "draft-8",
    legacyHeaders: false,
    keyGenerator: clientIp,
    message: { error: "too_many_requests" },
    ...options,
  });

/** Toute l'API. Large : les membres d'un même club partagent souvent une IP. */
export const apiLimiter = limiter({
  identifier: "api",
  windowMs: minutes(1),
  limit: 300,
  // Stripe appelle le webhook depuis ses propres serveurs, et `/health` sert à la supervision.
  skip: (req) => req.path === "/health" || req.path.endsWith("/credits/webhook"),
});

/** Échecs de connexion depuis une même IP, quel que soit le compte visé. */
export const loginIpLimiter = limiter({
  identifier: "login-ip",
  windowMs: minutes(15),
  limit: 30,
  skipSuccessfulRequests: true,
});

/** Échecs de connexion sur un même compte, quelle que soit l'IP. */
export const loginEmailLimiter = limiter({
  identifier: "login-email",
  windowMs: minutes(15),
  limit: 10,
  skipSuccessfulRequests: true,
  keyGenerator: (req) => (typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : clientIp(req)),
});

/** Créations de compte. */
export const signupLimiter = limiter({ identifier: "signup", windowMs: minutes(60), limit: 20 });

/** Publications sur le mur d'actualité, par compte : elles sont en ligne immédiatement. */
export const newsLimiter = limiter({
  identifier: "news",
  windowMs: minutes(60),
  limit: 20,
  keyGenerator: (req) => req.user?.id ?? clientIp(req),
});

/** Annonces d'interclub, par compte : chacune envoie des e-mails à tout un département. */
export const interclubCallLimiter = limiter({
  identifier: "interclub-call",
  windowMs: minutes(60),
  limit: 10,
  keyGenerator: (req) => req.user?.id ?? clientIp(req),
});

/** Liens d'invitation, publics : freine la recherche de jetons au hasard. */
export const inviteLimiter = limiter({ identifier: "invite", windowMs: minutes(15), limit: 60 });
