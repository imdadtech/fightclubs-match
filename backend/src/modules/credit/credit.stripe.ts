import Stripe from "stripe";

let client: Stripe | undefined;

/** Client Stripe, ou `undefined` si `STRIPE_SECRET_KEY` n'est pas renseignée (les achats sont alors indisponibles). */
export function getStripe(): Stripe | undefined {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return undefined;
  client ??= new Stripe(key);
  return client;
}
