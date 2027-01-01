/**
 * Mesure d'audience (Firebase Analytics). Rien n'est chargé ni envoyé sans l'accord de la personne.
 * Ne jamais envoyer de donnée personnelle (nom, e-mail, téléphone) ni d'identifiant présent dans une adresse.
 */
import type { Analytics } from "firebase/analytics";
import { firebaseApp, firebaseConfig } from "./firebase";

export type Consent = "granted" | "denied";

const STORAGE_KEY = "fightclubs:analytics";

const measurementId = () => import.meta.env.VITE_FIREBASE_MEASUREMENT_ID as string | undefined;

/** Faux tant que Firebase Analytics n'est pas configuré : ni bandeau ni envoi. */
export const analyticsConfigured = () => !!(firebaseConfig.apiKey && measurementId());

export function getConsent(): Consent | null {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved === "granted" || saved === "denied" ? saved : null;
  } catch {
    return null;
  }
}

/** Chemin sans jeton ni identifiant : « /combattant/:token », « /interclubs/:id/programme ». */
export function cleanPath(pathname: string): string {
  return pathname
    .replace(/^\/combattant\/[^/]+/, "/combattant/:token")
    .replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi, ":id");
}

/** Remplace l'adresse et le référent que Google Analytics lirait sinon dans le navigateur. */
const pageParams = () => ({
  page_location: window.location.origin + cleanPath(window.location.pathname),
  page_referrer: "",
  page_title: "FightClubs Match",
});

type Client = { sdk: typeof import("firebase/analytics"); analytics: Analytics };

let client: Promise<Client | null> | undefined;

/** Charge le SDK une seule fois, au premier envoi autorisé. */
function load(): Promise<Client | null> {
  client ??= (async () => {
    const sdk = await import("firebase/analytics");
    if (!(await sdk.isSupported())) return null;
    const analytics = sdk.initializeAnalytics(firebaseApp(), {
      config: { send_page_view: false, allow_google_signals: false, ...pageParams() },
    });
    return { sdk, analytics };
  })().catch((err) => {
    console.error(err);
    return null;
  });
  return client;
}

/** Envoie un événement si la personne a accepté. Ne lève jamais et ne bloque pas l'appelant. */
export function track(name: string, params: Record<string, string | number | boolean> = {}): void {
  if (!analyticsConfigured() || getConsent() !== "granted") return;
  const page = pageParams(); // lue tout de suite : la personne peut changer d'écran pendant le chargement
  void load()
    .then((loaded) => loaded?.sdk.logEvent(loaded.analytics, name, { ...params, ...page }))
    .catch((err) => console.error(err));
}

export const trackPageView = () => track("page_view");

export function setConsent(consent: Consent): void {
  try {
    localStorage.setItem(STORAGE_KEY, consent);
  } catch {
    return;
  }
  // Après un retrait puis un nouvel accord, ou un retrait seul : la collecte suit le choix.
  void client?.then((loaded) => loaded?.sdk.setAnalyticsCollectionEnabled(loaded.analytics, consent === "granted"));
  if (consent === "granted") trackPageView();
}

const OPEN_EVENT = "fightclubs:consent";

/** Rouvre le bandeau pour changer d'avis. */
export const openConsent = () => window.dispatchEvent(new Event(OPEN_EVENT));

export function onOpenConsent(listener: () => void): () => void {
  window.addEventListener(OPEN_EVENT, listener);
  return () => window.removeEventListener(OPEN_EVENT, listener);
}
