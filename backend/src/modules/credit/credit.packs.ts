/** Lots de crédits en vente. Les prix sont en centimes d'euro ; modifier ici suffit, rien n'est créé côté Stripe. */
export const CREDIT_PACKS = [
  { id: "pack-10", credits: 10, priceCents: 500 },
  { id: "pack-30", credits: 30, priceCents: 1200 },
  { id: "pack-100", credits: 100, priceCents: 3500 },
] as const;

export type CreditPack = (typeof CREDIT_PACKS)[number];

export const findPack = (id: string): CreditPack | undefined => CREDIT_PACKS.find((p) => p.id === id);

/** Prix en crédits des actions payantes. */
export const OPPONENT_DETAIL_COST = 1;
