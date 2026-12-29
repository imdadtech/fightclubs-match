import { locale, LOCALES, setLocale, t } from "../../i18n";
import type { Locale } from "../../i18n";

/** Choix de la langue du site ; la page est rechargée dans la nouvelle langue. */
function LanguageSelect({ className = "" }: { className?: string }) {
  return (
    <select
      aria-label={t("Langue")}
      value={locale}
      onChange={(e) => setLocale(e.target.value as Locale)}
      className={`!w-auto flex-none !text-[14px] ${className}`}
      data-no-print
    >
      {LOCALES.map((l) => (
        <option key={l.value} value={l.value} lang={l.value}>
          {l.label}
        </option>
      ))}
    </select>
  );
}

export default LanguageSelect;
