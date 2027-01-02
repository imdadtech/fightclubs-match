import { t } from "../../lib/i18n.js";
import type { Locale } from "../../lib/i18n.js";
import { isOpponentUnlocked } from "../credit/credit.service.js";
import { mailClub } from "../notification/mail.js";
import { notifyClub } from "../notification/push.js";

interface Side {
  firstName: string;
  lastName: string;
  clubId: string;
  club: { name: string };
}

/** Ce qu'il faut d'une proposition pour prévenir l'autre club. */
export interface NotifiedProposal {
  id: string;
  sparring: boolean;
  fromFighterId: string;
  /** Renseigné quand la proposition est née d'une réponse à une annonce. */
  announcementResponse?: unknown;
  fromFighter: Side;
  toFighter: Side;
}

// Comme sur le reste du site, seule l'initiale du nom d'un combattant est partagée avec l'autre club.
const name = (f: Side) => `${f.firstName} ${f.lastName.charAt(0)}.`;
const versus = (locale: Locale, p: NotifiedProposal) => t(locale, "{first} contre {second}", { first: name(p.fromFighter), second: name(p.toFighter) });

/**
 * Nom du club à citer au destinataire. Le club qui a publié une annonce ne connaît pas encore celui du combattant qui
 * a répondu tant qu'il ne l'a pas débloqué : on ne le nomme alors pas dans la notification.
 */
async function clubLabel(p: NotifiedProposal, actor: Side, recipientClubId: string) {
  const hidden =
    Boolean(p.announcementResponse) &&
    actor === p.fromFighter &&
    recipientClubId === p.toFighter.clubId &&
    !(await isOpponentUnlocked(recipientClubId, p.fromFighterId));
  return hidden ? null : actor.club.name;
}

interface Message {
  type: string;
  title: string;
  body: string;
  /** Écran ouvert au clic sur le push et par le bouton de l'e-mail. */
  url: string;
  action: string;
}

/** Prévient les comptes d'un club : notification push et e-mail, dans la langue de chacun. Ne lève jamais. */
function send(clubId: string, message: (locale: Locale) => Message, proposal: NotifiedProposal) {
  const origin = process.env.FRONTEND_URL ?? "http://localhost:5173";
  const { type, url } = message("fr");
  void notifyClub(clubId, (locale) => message(locale), { type, proposalId: proposal.id, url });
  void mailClub(clubId, (locale) => {
    const m = message(locale);
    return {
      subject: m.title,
      title: m.title,
      intro: m.body,
      details: [t(locale, proposal.sparring ? "Sparring : {fight}" : "Combat : {fight}", { fight: versus(locale, proposal) })],
      action: m.action,
      url: `${origin}${url}`,
      footer: proposal.sparring
        ? t(locale, "Vous recevez cet e-mail parce qu'un sparring proposé par ou à votre club a évolué sur FightClubs.")
        : t(locale, "Vous recevez cet e-mail parce qu'un combat proposé par ou à votre club a évolué sur FightClubs."),
    };
  });
}

/** Le destinataire accepte ou refuse : le club qui a proposé le combat est prévenu. */
export function notifyAnswered(p: NotifiedProposal, accepted: boolean) {
  const club = p.toFighter.club.name;
  send(
    p.fromFighter.clubId,
    (l) => {
      const params = { club, fight: versus(l, p) };
      if (p.sparring) {
        return accepted
          ? { type: "proposal_accepted", title: t(l, "Sparring accepté"), body: t(l, "{club} a accepté votre sparring : {fight}. Ses coordonnées sont disponibles.", params), url: `/notifications/${p.id}`, action: t(l, "Voir les coordonnées") }
          : { type: "proposal_declined", title: t(l, "Sparring refusé"), body: t(l, "{club} a refusé votre sparring : {fight}.", params), url: "/notifications?boite=envoyees", action: t(l, "Voir mes propositions") };
      }
      return accepted
        ? { type: "proposal_accepted", title: t(l, "Combat accepté"), body: t(l, "{club} a accepté votre proposition : {fight}. Ses coordonnées sont disponibles.", params), url: `/notifications/${p.id}`, action: t(l, "Voir les coordonnées") }
        : { type: "proposal_declined", title: t(l, "Combat refusé"), body: t(l, "{club} a refusé votre proposition : {fight}.", params), url: "/notifications?boite=envoyees", action: t(l, "Voir mes propositions") };
    },
    p,
  );
}

/** Un club confirme le combat : l'autre club est prévenu ; `both` quand c'est désormais confirmé des deux côtés. */
export async function notifyConfirmed(p: NotifiedProposal, byClubId: string, both: boolean) {
  const confirmer = p.fromFighter.clubId === byClubId ? p.fromFighter : p.toFighter;
  const other = confirmer === p.fromFighter ? p.toFighter : p.fromFighter;
  const who = await clubLabel(p, confirmer, other.clubId).catch(() => null);
  send(
    other.clubId,
    (l) => {
      const params = { club: who ?? t(l, "L'autre club"), fight: versus(l, p) };
      return both
        ? { type: "proposal_confirmed", title: t(l, "Combat confirmé"), body: t(l, "Les deux clubs ont confirmé le combat {fight}. Vous pourrez saisir le résultat après la rencontre.", params), url: `/notifications/${p.id}`, action: t(l, "Voir le combat") }
        : { type: "proposal_confirmed", title: t(l, "Combat confirmé par l'autre club"), body: t(l, "{club} a confirmé le combat {fight}. Confirmez-le à votre tour.", params), url: `/notifications/${p.id}`, action: t(l, "Confirmer le combat") };
    },
    p,
  );
}

const OUTCOME = {
  FROM: (l: Locale, p: NotifiedProposal) => t(l, "victoire de {name}", { name: name(p.fromFighter) }),
  TO: (l: Locale, p: NotifiedProposal) => t(l, "victoire de {name}", { name: name(p.toFighter) }),
  DRAW: (l: Locale) => t(l, "match nul"),
} as const;

/** Un club enregistre le résultat : l'autre club est prévenu et peut le contester depuis l'écran du combat. */
export async function notifyResult(p: NotifiedProposal, byClubId: string, winner: keyof typeof OUTCOME) {
  const recorder = p.fromFighter.clubId === byClubId ? p.fromFighter : p.toFighter;
  const other = recorder === p.fromFighter ? p.toFighter : p.fromFighter;
  const who = await clubLabel(p, recorder, other.clubId).catch(() => null);
  send(
    other.clubId,
    (l) => ({
      type: "proposal_result",
      title: t(l, "Résultat enregistré"),
      body: t(l, "{club} a enregistré le résultat de {fight} : {outcome}. Le palmarès est mis à jour ; en cas de désaccord, vous pouvez le contester.", {
        club: who ?? t(l, "L'autre club"),
        fight: versus(l, p),
        outcome: OUTCOME[winner](l, p),
      }),
      url: `/notifications/${p.id}`,
      action: t(l, "Voir le résultat"),
    }),
    p,
  );
}
