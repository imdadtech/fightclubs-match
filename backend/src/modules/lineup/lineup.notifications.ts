import { formatDate, t } from "../../lib/i18n.js";
import type { Locale } from "../../lib/i18n.js";
import { mailClub } from "../notification/mail.js";
import { notifyClub } from "../notification/push.js";

/** Prévient un club invité qu'il doit choisir ses boxeurs (push et e-mail). Ne lève jamais. */
export function notifyInvited(guest: { clubId: string; participantId: string }, interclub: { id: string; date: Date }, organizer: string) {
  const origin = process.env.FRONTEND_URL ?? "http://localhost:5173";
  const url = `/interclubs/participations/${guest.participantId}`;
  const message = (l: Locale) => ({
    type: "interclub_invitation",
    title: t(l, "Invitation à un interclub"),
    body: t(l, "{club} t'invite à son interclub. Choisis tes boxeurs.", { club: organizer }),
    url,
    action: t(l, "Choisir mes boxeurs"),
  });
  void notifyClub(guest.clubId, message, { type: "interclub_invitation", interclubId: interclub.id, url });
  void mailClub(guest.clubId, (l) => {
    const m = message(l);
    return {
      subject: m.title,
      title: m.title,
      intro: m.body,
      details: [t(l, "Date de l'interclub : {date}", { date: formatDate(l, interclub.date) })],
      action: m.action,
      url: `${origin}${url}`,
      footer: t(l, "Vous recevez cet e-mail parce que votre club est invité à un interclub sur FightClubs."),
    };
  });
}
