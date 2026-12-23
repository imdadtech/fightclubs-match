import { initializeApp } from "firebase/app";
import { getMessaging, getToken, isSupported } from "firebase/messaging";
import { api } from "./api";

const env = import.meta.env as Record<string, string | undefined>;
const config = {
  apiKey: env.VITE_FIREBASE_API_KEY,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID,
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: env.VITE_FIREBASE_APP_ID,
};
const vapidKey = env.VITE_FIREBASE_VAPID_KEY;

export type PushSupport = "unsupported" | "denied" | "default" | "granted";

/** État des notifications push sur cet appareil (« unsupported » si navigateur ou Firebase non configurés). */
export async function pushSupport(): Promise<PushSupport> {
  if (!config.apiKey || !vapidKey || typeof Notification === "undefined" || !(await isSupported().catch(() => false)))
    return "unsupported";
  return Notification.permission;
}

/**
 * Demande l'autorisation (si besoin), récupère le jeton FCM et l'enregistre côté API.
 * À appeler depuis un clic pour la première demande ; sans clic, seulement si l'autorisation est déjà donnée.
 */
export async function enablePush(): Promise<PushSupport> {
  if ((await pushSupport()) === "unsupported") return "unsupported";
  const permission = await Notification.requestPermission();
  if (permission !== "granted") return permission;

  // Le service worker lit sa configuration dans l'URL : il ne peut pas lire `import.meta.env`.
  const params = new URLSearchParams(config as Record<string, string>);
  const registration = await navigator.serviceWorker.register(`/firebase-messaging-sw.js?${params}`);
  const fcmToken = await getToken(getMessaging(initializeApp(config)), {
    vapidKey,
    serviceWorkerRegistration: registration,
  });
  await api("/notifications/token", { method: "PUT", body: { fcmToken } });
  return "granted";
}

/** Ré-enregistre le jeton si l'autorisation est déjà donnée, sans jamais afficher de demande. Ne lève jamais. */
export async function syncPush(): Promise<void> {
  try {
    if ((await pushSupport()) === "granted") await enablePush();
  } catch (err) {
    console.error(err);
  }
}

/** Clic sur une notification alors que l'app est ouverte : affiche l'écran demandé par le service worker. */
export function listenNotificationClicks(): void {
  if (!("serviceWorker" in navigator)) return;
  navigator.serviceWorker.addEventListener("message", (event) => {
    // Chargement complet : les données sont à jour même si l'écran visé est déjà affiché.
    if (event.data?.type === "notification_click") window.location.assign(event.data.url);
  });
  // Avec `addEventListener`, les messages ne sont distribués qu'après cet appel.
  navigator.serviceWorker.startMessages();
}

/** Retire le jeton côté API (déconnexion). Ne lève jamais. */
export const disablePush = () => api("/notifications/token", { method: "DELETE" }).catch(() => undefined);
