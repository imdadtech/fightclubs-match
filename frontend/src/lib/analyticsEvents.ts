/**
 * Événements métier, déduits des appels API réussis : un seul endroit à tenir à jour.
 * Les noms sont repris par le tableau de bord (`dashboard/src/stats/stats.queries.ts`).
 */
const EVENTS: [method: string, path: RegExp, name: string][] = [
  ["POST", /^\/auth\/signup\/club$/, "sign_up"],
  ["POST", /^\/auth\/login$/, "login"],
  ["POST", /^\/fighters$/, "fighter_added"],
  ["POST", /^\/invites$/, "fighter_invite_created"],
  ["POST", /^\/invites\/[^/]+$/, "fighter_self_registered"],
  ["GET", /^\/opponents$/, "opponent_search"],
  ["POST", /^\/opponents\/[^/]+\/unlock$/, "opponent_unlocked"],
  ["POST", /^\/proposals$/, "proposal_sent"],
  ["POST", /^\/proposals\/[^/]+\/accept$/, "proposal_accepted"],
  ["POST", /^\/proposals\/[^/]+\/decline$/, "proposal_declined"],
  ["POST", /^\/proposals\/[^/]+\/confirm$/, "fight_confirmed"],
  ["POST", /^\/announcements$/, "announcement_published"],
  ["POST", /^\/announcements\/[^/]+\/responses$/, "announcement_response"],
  ["POST", /^\/interclubs$/, "interclub_created"],
  ["POST", /^\/interclub-calls$/, "interclub_call_published"],
  ["POST", /^\/interclub-calls\/[^/]+\/responses$/, "interclub_call_response"],
  ["POST", /^\/interclubs\/[^/]+\/sparrings\/validate$/, "sparrings_validated"],
  ["POST", /^\/events$/, "event_published"],
  ["POST", /^\/news(\/admin)?$/, "news_published"],
  ["PUT", /^\/attendance\/courses\/[^/]+\/sheet$/, "attendance_taken"],
  ["POST", /^\/credits\/checkout$/, "begin_checkout"],
  ["POST", /^\/credits\/checkout\/confirm$/, "credits_purchased"],
];

/** Nom de l'événement d'un appel, s'il y en a un. La chaîne de requête est ignorée. */
export function eventFor(method: string, path: string): string | undefined {
  const pathname = path.split("?")[0];
  return EVENTS.find(([m, pattern]) => m === method && pattern.test(pathname))?.[2];
}
