import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { analyticsConfigured, getConsent, onOpenConsent, setConsent, trackPageView } from "../../lib/analytics";
import type { Consent } from "../../lib/analytics";
import { t } from "../../i18n";
import Button from "../atoms/Buttons";

/** Suit les pages vues et demande l'accord de mesure d'audience. Accepter et refuser ont le même poids. */
function AnalyticsConsent() {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(() => analyticsConfigured() && getConsent() === null);

  useEffect(() => trackPageView(), [pathname]);
  useEffect(() => onOpenConsent(() => setOpen(analyticsConfigured())), []);

  if (!open) return null;

  const choose = (consent: Consent) => {
    setConsent(consent);
    setOpen(false);
  };

  return (
    <section
      aria-label={t("Mesure d'audience")}
      data-no-print
      className="fixed inset-x-3 bottom-3 z-50 mx-auto flex max-w-xl flex-col gap-3 rounded-lg border-2 border-ink bg-surface-raised p-4 shadow-lift"
    >
      <p className="m-0 text-body">
        {t("Acceptes-tu que Google Analytics mesure les pages vues et les actions, pour améliorer le service ? Ni ton nom ni tes coordonnées ne sont envoyés.")}
      </p>
      <div className="flex flex-wrap justify-end gap-3">
        <Button variant="secondary" size="sm" onClick={() => choose("denied")}>
          {t("Refuser")}
        </Button>
        <Button variant="secondary" size="sm" onClick={() => choose("granted")}>
          {t("Accepter")}
        </Button>
      </div>
    </section>
  );
}

export default AnalyticsConsent;
