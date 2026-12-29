import { readFileSync } from "node:fs";
import { applicationDefault, cert, getApps, initializeApp } from "firebase-admin/app";
import { getMessaging } from "firebase-admin/messaging";
import { prisma } from "../../db/prisma.js";
import { byLocale } from "../../lib/i18n.js";
import type { Locale } from "../../lib/i18n.js";
import { logger } from "../../lib/logger.js";

const log = logger.child({ module: "push" });

/**
 * Firebase est initialisé au premier envoi :
 * - avec `FIREBASE_SERVICE_ACCOUNT` si elle est définie : chemin du fichier JSON du compte de service (dev) ou son contenu sur une ligne ;
 * - sinon, sur Cloud Run (`K_SERVICE` défini), avec les Application Default Credentials du compte de service du service ;
 * - sinon, les notifications sont désactivées (utile en dev) au lieu de planter.
 */
function messaging() {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!raw && !process.env.K_SERVICE) return undefined;
  if (getApps().length === 0) {
    const credential = raw
      ? cert(JSON.parse(raw.trim().startsWith("{") ? raw : readFileSync(raw, "utf8")))
      : applicationDefault();
    initializeApp({ credential });
  }
  return getMessaging();
}

const STALE_CODES = new Set(["messaging/registration-token-not-registered", "messaging/invalid-registration-token"]);

/** Envoie une notification push à tous les comptes d'un club, chacun dans sa langue. Ne lève jamais : un échec d'envoi ne doit pas casser l'action. */
export async function notifyClub(
  clubId: string,
  notification: (locale: Locale) => { title: string; body: string },
  /** `url` : chemin de l'écran ouvert au clic sur la notification (ex. « /annonces/abc »). */
  data: { url: string } & Record<string, string>,
) {
  try {
    const fcm = messaging();
    if (!fcm) {
      log.debug("Firebase non configuré, notification ignorée");
      return;
    }
    const rows = await prisma.userAppData.findMany({
      where: { user: { clubId } },
      select: { fcmToken: true, user: { select: { locale: true } } },
    });

    for (const [locale, group] of byLocale(rows, (r) => r.user.locale)) {
      const tokens = group.map((r) => r.fcmToken);
      const result = await fcm.sendEachForMulticast({ tokens, notification: notification(locale), data });

      const stale = tokens.filter((_, i) => {
        const code = result.responses[i]?.error?.code;
        return code !== undefined && STALE_CODES.has(code);
      });
      if (stale.length > 0) await prisma.userAppData.deleteMany({ where: { fcmToken: { in: stale } } });
    }
  } catch (err) {
    log.error("Échec de l'envoi de la notification push", err, { clubId });
  }
}
