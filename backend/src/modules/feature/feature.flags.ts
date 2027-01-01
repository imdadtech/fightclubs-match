/**
 * Feature flags, lus dans l'environnement à chaque appel : les changer ne demande qu'un redémarrage. Le front les
 * reçoit par `GET /features`.
 */

/** Crédits (désactivés par défaut) : à faux, fiches et clubs sont débloqués gratuitement et aucun achat n'est possible. */
export const creditsEnabled = () => process.env.CREDITS_ENABLED === "true";
