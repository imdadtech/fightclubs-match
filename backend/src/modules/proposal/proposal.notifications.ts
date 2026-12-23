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
  fromFighterId: string;
  /** Renseigné quand la proposition est née d'une réponse à une annonce. */
  announcementResponse?: unknown;
  fromFighter: Side;
  toFighter: Side;
}

// Comme sur le reste du site, seule l'initiale du nom d'un combattant est partagée avec l'autre club.
const name = (f: Side) => `${f.firstName} ${f.lastName.charAt(0)}.`;
const versus = (p: NotifiedProposal) => `${name(p.fromFighter)} contre ${name(p.toFighter)}`;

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
  return hidden ? "L'autre club" : actor.club.name;
}

interface Message {
  type: string;
  title: string;
  body: string;
  /** Écran ouvert au clic sur le push et par le bouton de l'e-mail. */
  url: string;
  action: string;
}

/** Prévient les comptes d'un club : notification push et e-mail. Ne lève jamais. */
function send(clubId: string, m: Message, proposal: NotifiedProposal) {
  const origin = process.env.FRONTEND_URL ?? "http://localhost:5173";
  void notifyClub(clubId, { title: m.title, body: m.body }, { type: m.type, proposalId: proposal.id, url: m.url });
  void mailClub(clubId, {
    subject: m.title,
    title: m.title,
    intro: m.body,
    details: [`Combat : ${versus(proposal)}`],
    action: m.action,
    url: `${origin}${m.url}`,
    footer: "Vous recevez cet e-mail parce qu'un combat proposé par ou à votre club a évolué sur FightClubs.",
  });
}

/** Le destinataire accepte ou refuse : le club qui a proposé le combat est prévenu. */
export function notifyAnswered(p: NotifiedProposal, accepted: boolean) {
  const who = p.toFighter.club.name;
  send(
    p.fromFighter.clubId,
    accepted
      ? { type: "proposal_accepted", title: "Combat accepté", body: `${who} a accepté votre proposition : ${versus(p)}. Ses coordonnées sont disponibles.`, url: `/notifications/${p.id}`, action: "Voir les coordonnées" }
      : { type: "proposal_declined", title: "Combat refusé", body: `${who} a refusé votre proposition : ${versus(p)}.`, url: "/notifications?boite=envoyees", action: "Voir mes propositions" },
    p,
  );
}

/** Un club confirme le combat : l'autre club est prévenu ; `both` quand c'est désormais confirmé des deux côtés. */
export async function notifyConfirmed(p: NotifiedProposal, byClubId: string, both: boolean) {
  const confirmer = p.fromFighter.clubId === byClubId ? p.fromFighter : p.toFighter;
  const other = confirmer === p.fromFighter ? p.toFighter : p.fromFighter;
  const who = await clubLabel(p, confirmer, other.clubId).catch(() => "L'autre club");
  send(
    other.clubId,
    both
      ? { type: "proposal_confirmed", title: "Combat confirmé", body: `Les deux clubs ont confirmé le combat ${versus(p)}. Vous pourrez saisir le résultat après la rencontre.`, url: `/notifications/${p.id}`, action: "Voir le combat" }
      : { type: "proposal_confirmed", title: "Combat confirmé par l'autre club", body: `${who} a confirmé le combat ${versus(p)}. Confirmez-le à votre tour.`, url: `/notifications/${p.id}`, action: "Confirmer le combat" },
    p,
  );
}

const OUTCOME = {
  FROM: (p: NotifiedProposal) => `victoire de ${name(p.fromFighter)}`,
  TO: (p: NotifiedProposal) => `victoire de ${name(p.toFighter)}`,
  DRAW: () => "match nul",
} as const;

/** Un club enregistre le résultat : l'autre club est prévenu et peut le contester depuis l'écran du combat. */
export async function notifyResult(p: NotifiedProposal, byClubId: string, winner: keyof typeof OUTCOME) {
  const recorder = p.fromFighter.clubId === byClubId ? p.fromFighter : p.toFighter;
  const other = recorder === p.fromFighter ? p.toFighter : p.fromFighter;
  const who = await clubLabel(p, recorder, other.clubId).catch(() => "L'autre club");
  send(
    other.clubId,
    {
      type: "proposal_result",
      title: "Résultat enregistré",
      body: `${who} a enregistré le résultat de ${versus(p)} : ${OUTCOME[winner](p)}. Le palmarès est mis à jour ; en cas de désaccord, vous pouvez le contester.`,
      url: `/notifications/${p.id}`,
      action: "Voir le résultat",
    },
    p,
  );
}
