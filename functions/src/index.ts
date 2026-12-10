import { defineSecret, defineString } from "firebase-functions/params";
import { logger } from "firebase-functions";
import { onSchedule } from "firebase-functions/v2/scheduler";
import { sendMail } from "./mail.js";
import { clubsToRemind, renderReminder } from "./reminders.js";

// Mêmes secrets que le backend (Secret Manager) ; RESEND_API_KEY est à créer (voir README).
const DATABASE_URL = defineSecret("DATABASE_URL");
const RESEND_API_KEY = defineSecret("RESEND_API_KEY");
const FRONTEND_URL = defineString("FRONTEND_URL");
const MAIL_FROM = defineString("MAIL_FROM");

/** Le 1er de chaque mois impair (janvier, mars, mai…) à 9 h, heure de Paris : un rappel tous les deux mois. */
export const fighterUpdateReminder = onSchedule(
  { schedule: "0 9 1 */2 *", timeZone: "Europe/Paris", region: "europe-west1", secrets: [DATABASE_URL, RESEND_API_KEY], retryCount: 0 },
  async () => {
    const clubs = await clubsToRemind(DATABASE_URL.value());
    const profileUrl = `${FRONTEND_URL.value().replace(/\/$/, "")}/profil`;
    let sent = 0;
    let failed = 0;
    for (const club of clubs) {
      const content = renderReminder(club, profileUrl);
      // Un e-mail par compte : les adresses ne sont pas exposées entre elles, et un échec n'arrête pas les autres.
      for (const to of club.emails) {
        try {
          await sendMail(RESEND_API_KEY.value(), { from: MAIL_FROM.value(), to, ...content });
          sent++;
        } catch (error) {
          failed++;
          logger.error("Rappel non envoyé", { club: club.clubName, error: String(error) });
        }
      }
    }
    logger.info("Rappels combattants terminés", { clubs: clubs.length, sent, failed });
  },
);
