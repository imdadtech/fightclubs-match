import { api } from "./api";

export interface CreditPack {
  id: string;
  credits: number;
  /** Prix en centimes d'euro. */
  priceCents: number;
}

export interface CreditsInfo {
  balance: number;
  packs: CreditPack[];
  costs: { opponentDetail: number };
}

export interface CreditTransaction {
  id: string;
  /** Positif = achat, négatif = dépense. */
  amount: number;
  reason: "PURCHASE" | "OPPONENT_DETAIL";
  paidCents: number | null;
  createdAt: string;
}

export const REASON_LABEL: Record<CreditTransaction["reason"], string> = {
  PURCHASE: "Achat de crédits",
  OPPONENT_DETAIL: "Fiche adversaire débloquée",
};

export const getHistory = () => api<CreditTransaction[]>("/credits/history");
export const getCredits = () => api<CreditsInfo>("/credits");
/** Crée la session de paiement Stripe et renvoie son URL. */
export const startCheckout = (packId: string) => api<{ url: string }>("/credits/checkout", { method: "POST", body: { packId } });
/** Au retour de Stripe : crédite l'achat (idempotent). */
export const confirmCheckout = (sessionId: string) =>
  api<{ added: number; balance: number }>("/credits/checkout/confirm", { method: "POST", body: { sessionId } });
/** Débloque la fiche d'un adversaire (1 crédit, une seule fois). */
export const unlockOpponent = (id: string) => api<{ charged: boolean; balance: number }>(`/opponents/${id}/unlock`, { method: "POST" });

export const formatPrice = (cents: number) => `${(cents / 100).toFixed(2).replace(".", ",").replace(",00", "")} €`;
export const formatCredits = (n: number) => `${n} crédit${n > 1 ? "s" : ""}`;
