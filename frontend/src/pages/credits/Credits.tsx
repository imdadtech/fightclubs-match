import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import Toast from "../../components/molecules/Toast";
import PageHeader from "../../components/molecules/PageHeader";
import StateMessage from "../../components/molecules/StateMessage";
import { useAsync } from "../../hooks/useAsync";
import { formatPrice, getCredits } from "../../lib/credits";
import ClubShell from "../search/ClubShell";
import { plural, t } from "../../i18n";

/** Accueil des crédits : solde, puis accès à l'achat et à l'historique. */
function Credits() {
  const info = useAsync(getCredits, "credits");
  const location = useLocation();
  const navigate = useNavigate();
  // Retour d'un paiement réussi (état posé par la page d'achat) : toast, puis l'état est retiré pour qu'un rechargement ne le réaffiche pas.
  const [toast, setToast] = useState<string | undefined>(() => {
    const paid = (location.state as { paid?: { added: number } } | null)?.paid;
    if (!paid) return undefined;
    return paid.added > 0 ? plural(paid.added, "Paiement accepté : {n} crédit ajouté.", "Paiement accepté : {n} crédits ajoutés.") : t("Paiement accepté.");
  });
  useEffect(() => {
    if (location.state) navigate(location.pathname, { replace: true, state: null });
  }, [location.state, location.pathname, navigate]);

  return (
    <ClubShell>
      <PageHeader
        title={t("Crédits")}
        subtitle={t("Les crédits servent à débloquer la fiche détaillée d'un adversaire (1 crédit par fiche, une seule fois).")}
      />
      {info.status === "loading" && <StateMessage>{t("Chargement…")}</StateMessage>}
      {info.status === "error" && (
        <StateMessage alert>
          {t("Impossible de charger tes crédits. Recharge la page.")}
        </StateMessage>
      )}
      {info.status === "done" && (
        <>
          <div className="flex items-baseline gap-2 rounded-lg bg-surface-raised p-4 shadow-soft min-[900px]:p-5.5">
            <span className="font-display text-[36px] leading-10 font-black min-[900px]:text-[48px] min-[900px]:leading-13">
              {info.data.balance}
            </span>
            <span className="text-[14px] font-semibold text-ink-muted min-[900px]:text-[16px]">
              {info.data.balance > 1
                ? t("crédits disponibles")
                : t("crédit disponible")}
            </span>
          </div>
          <nav
            aria-label={t("Crédits")}
            className="flex flex-col overflow-hidden rounded-lg border border-line bg-surface-raised"
          >
            {[
              {
                to: "/credits/tarifs",
                title: t("Acheter des crédits"),
                hint: t("À partir de {v}", { v: formatPrice(Math.min(...info.data.packs.map((p) => p.priceCents))) }),
              },
              {
                to: "/credits/historique",
                title: t("Historique"),
                hint: t("Achats et dépenses"),
              },
            ].map(({ to, title, hint }, i) => (
              <Link
                key={to}
                to={to}
                className={`flex items-center justify-between gap-3 px-4 py-3.5 text-ink no-underline hover:bg-surface-sunken focus-visible:outline-3 focus-visible:outline-offset-[-3px] focus-visible:outline-ink min-[900px]:px-5.5 min-[900px]:py-4.5 ${i > 0 ? "border-t border-line" : ""}`}
              >
                <span className="flex flex-col">
                  <span className="text-[16px] font-bold min-[900px]:text-[17px]">
                    {title}
                  </span>
                  <span className="text-[13px] text-ink-muted min-[900px]:text-[14px]">
                    {hint}
                  </span>
                </span>
                <span
                  aria-hidden="true"
                  className="text-[22px] leading-none text-ink-muted"
                >
                  ›
                </span>
              </Link>
            ))}
          </nav>
        </>
      )}
      {toast && <Toast message={toast} onClose={() => setToast(undefined)} />}
    </ClubShell>
  );
}

export default Credits;
