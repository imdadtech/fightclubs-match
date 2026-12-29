import { api } from "./api";
import { intlLocale, plural, t } from "../i18n";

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
  PURCHASE: t("Achat de crédits"),
  OPPONENT_DETAIL: t("Fiche adversaire débloquée"),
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

export const formatPrice = (cents: number) => new Intl.NumberFormat(intlLocale, { style: "currency", currency: "EUR", minimumFractionDigits: cents % 100 ? 2 : 0 }).format(cents / 100);
export const formatCredits = (n: number) => plural(n, "{n} crédit", "{n} crédits");
