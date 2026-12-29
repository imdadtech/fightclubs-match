/**
 * Langue des textes que l'API écrit elle-même (e-mails, notifications push, paiement). Comme sur le front, la phrase
 * française est la clé ; la langue d'un compte est `User.locale`, tenue à jour depuis l'en-tête `X-Locale`.
 */
import en from "./locales/en.js";
import es from "./locales/es.js";

export const LOCALES = ["fr", "en", "es"] as const;
export type Locale = (typeof LOCALES)[number];

export const isLocale = (value: unknown): value is Locale => LOCALES.some((l) => l === value);
export const toLocale = (value: unknown): Locale => (isLocale(value) ? value : "fr");

const dictionaries: Record<Locale, Record<string, string> | undefined> = { fr: undefined, en, es };
const INTL: Record<Locale, string> = { fr: "fr-FR", en: "en-GB", es: "es-ES" };

/** Traduit `text` et remplace les `{nom}` ; sans traduction, le français est renvoyé. */
export function t(locale: Locale, text: string, params?: Record<string, string | number>) {
  const translated = dictionaries[locale]?.[text] ?? text;
  return params ? translated.replace(/\{(\w+)\}/g, (match, name: string) => String(params[name] ?? match)) : translated;
}

export const formatDate = (locale: Locale, date: Date) => date.toLocaleDateString(INTL[locale], { timeZone: "UTC" });
export const formatKg = (locale: Locale, kg: number) => `−${kg.toLocaleString(INTL[locale])} kg`;

/** Regroupe des destinataires par langue, pour écrire à chacun dans la sienne. */
export function byLocale<T>(items: T[], localeOf: (item: T) => string) {
  const groups = new Map<Locale, T[]>();
  for (const item of items) {
    const locale = toLocale(localeOf(item));
    groups.set(locale, [...(groups.get(locale) ?? []), item]);
  }
  return groups;
}
