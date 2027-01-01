import { locale, LOCALES, setLocale, t } from "../../i18n";

/** Choix de la langue du site (FR, EN, ES) ; la page est rechargée dans la nouvelle langue. */
function LanguageSelect({ className = "" }: { className?: string }) {
  return (
    <div
      role="group"
      aria-label={t("Langue")}
      className={`inline-flex flex-none gap-0.5 rounded-pill border border-line-strong p-0.5 ${className}`}
      data-no-print
    >
      {LOCALES.map((l) => (
        <button
          key={l.value}
          type="button"
          lang={l.value}
          aria-label={l.label}
          aria-pressed={l.value === locale}
          onClick={() => l.value !== locale && setLocale(l.value)}
          className={
            "h-7 min-w-8 cursor-pointer rounded-pill border-0 px-1.5 text-[12px] font-bold uppercase " +
            "focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ink " +
            (l.value === locale ? "bg-ink text-canvas" : "bg-transparent text-ink-muted hover:text-ink")
          }
        >
          {l.value}
        </button>
      ))}
    </div>
  );
}

export default LanguageSelect;
