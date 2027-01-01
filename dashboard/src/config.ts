import { z } from "zod";

const schema = z.object({
  GOOGLE_CLOUD_PROJECT: z.string().min(1),
  // Jeu de données de l'export Google Analytics (« analytics_<ID de propriété> »). Vide : détecté dans le projet.
  BQ_DATASET: z.string().regex(/^(analytics_\d+)?$/).default(""),
  // Adresses Google autorisées, séparées par des virgules.
  ALLOWED_EMAILS: z.string().min(3),
  FIREBASE_API_KEY: z.string().min(1),
  FIREBASE_AUTH_DOMAIN: z.string().min(1),
  PORT: z.coerce.number().default(8080),
});

const env = schema.parse(process.env);

export const config = {
  ...env,
  allowedEmails: new Set(env.ALLOWED_EMAILS.split(",").map((e) => e.trim().toLowerCase()).filter(Boolean)),
};
