import { initializeApp } from "firebase/app";
import type { FirebaseApp } from "firebase/app";

const env = import.meta.env as Record<string, string | undefined>;

/** Configuration de l'app web Firebase, partagée par les notifications push et la mesure d'audience. */
export const firebaseConfig = {
  apiKey: env.VITE_FIREBASE_API_KEY,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID,
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: env.VITE_FIREBASE_APP_ID,
};

let app: FirebaseApp | undefined;

/**
 * Instance unique : `initializeApp` lève une erreur si elle est rappelée avec une configuration différente.
 * `measurementId` n'est utile qu'à Analytics et ne gêne pas la messagerie.
 */
export function firebaseApp(): FirebaseApp {
  app ??= initializeApp({ ...firebaseConfig, measurementId: env.VITE_FIREBASE_MEASUREMENT_ID });
  return app;
}
