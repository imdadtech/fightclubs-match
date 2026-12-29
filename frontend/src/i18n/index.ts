/**
 * Traductions. La phrase française est la clé : `t("Faire l'appel")`. La langue est fixée au chargement de la page
 * (changer de langue la recharge), `t` peut donc servir jusque dans les constantes de module.
 */
import en from "./en";
import es from "./es";

export const LOCALES = [
  { value: "fr", label: "Français", intl: "fr-FR" },
  { value: "en", label: "English", intl: "en-GB" },
  { value: "es", label: "Español", intl: "es-ES" },
] as const;

export type Locale = (typeof LOCALES)[number]["value"];

const STORAGE_KEY = "fightclubs:locale";
const isLocale = (value: unknown): value is Locale => LOCALES.some((l) => l.value === value);

/** Choix mémorisé, sinon première langue du navigateur que l'on propose, sinon français. */
function detect(): Locale {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (isLocale(saved)) return saved;
  } catch {
    // Stockage indisponible : langue du navigateur.
  }
  const preferred = [...(navigator.languages ?? []), navigator.language].map((l) => l?.slice(0, 2).toLowerCase());
  return preferred.find(isLocale) ?? "fr";
}

export const locale: Locale = detect();
export const intlLocale = LOCALES.find((l) => l.value === locale)!.intl;
document.documentElement.lang = locale;

const dictionary: Record<string, string> | undefined = { fr: undefined, en, es }[locale];

export type Params = Record<string, string | number>;

/** Traduit `text` et remplace les `{nom}`. Sans traduction, le français est affiché. */
export function t(text: string, params?: Params): string {
  const translated = dictionary?.[text] ?? text;
  return params ? translated.replace(/\{(\w+)\}/g, (match, name: string) => String(params[name] ?? match)) : translated;
}

const pluralRules = new Intl.PluralRules(intlLocale);

/** Accord selon le nombre (`{n}`) : en français 0 est au singulier, pas en anglais ni en espagnol. */
export const plural = (n: number, one: string, other: string, params?: Params) =>
  t(pluralRules.select(n) === "one" ? one : other, { n, ...params });

export const formatNumber = (n: number) => n.toLocaleString(intlLocale, { useGrouping: false, maximumFractionDigits: 2 });

export function setLocale(next: Locale) {
  try {
    localStorage.setItem(STORAGE_KEY, next);
  } catch {
    return;
  }
  window.location.reload();
}
