import { formatDate, t } from "../../lib/i18n.js";
import type { Locale } from "../../lib/i18n.js";
import { mailClub } from "../notification/mail.js";
import { notifyClub } from "../notification/push.js";

interface Call {
  id: string;
  date: Date;
  place: string;
}

interface Message {
  type: string;
  title: string;
  body: string;
  url: string;
  action: string;
}

/** Prévient les comptes d'un club (push et e-mail, dans la langue de chacun). Ne lève jamais. */
function send(clubId: string, call: Call, message: (l: Locale) => Message) {
  const origin = process.env.FRONTEND_URL ?? "http://localhost:5173";
  const { type, url } = message("fr");
  void notifyClub(clubId, message, { type, interclubCallId: call.id, url });
  void mailClub(clubId, (l) => {
    const m = message(l);
    return {
      subject: m.title,
      title: m.title,
      intro: m.body,
      details: [t(l, "Date de l'interclub : {date}", { date: formatDate(l, call.date) }), t(l, "Lieu : {place}", { place: call.place })],
      action: m.action,
      url: `${origin}${url}`,
      footer: t(l, "Vous recevez cet e-mail à propos d'une annonce d'interclub sur FightClubs."),
    };
  });
}

const RECEIVED = "/notifications?boite=annonces";

export const notifyPublished = (clubId: string, call: Call, club: string) =>
  send(clubId, call, (l) => ({
    type: "interclub_call_received",
    title: t(l, "Annonce d'interclub"),
    body: t(l, "{club} organise un interclub et cherche des clubs participants.", { club }),
    url: RECEIVED,
    action: t(l, "Voir l'annonce"),
  }));

export const notifyInterest = (ownerClubId: string, call: Call, club: string) =>
  send(ownerClubId, call, (l) => ({
    type: "interclub_call_response",
    title: t(l, "Un club veut participer à votre interclub"),
    body: t(l, "{club} souhaite participer. Acceptez ou déclinez sa demande.", { club }),
    url: "/annonces",
    action: t(l, "Voir la réponse"),
  }));

export const notifyAnswer = (clubId: string, call: Call, club: string, accepted: boolean) =>
  send(clubId, call, (l) => ({
    type: accepted ? "interclub_call_accepted" : "interclub_call_declined",
    title: accepted ? t(l, "Participation acceptée") : t(l, "Participation déclinée"),
    body: accepted
      ? t(l, "{club} a accepté votre participation. Ses coordonnées sont disponibles.", { club })
      : t(l, "{club} a décliné votre participation.", { club }),
    url: RECEIVED,
    action: t(l, "Voir l'annonce"),
  }));
