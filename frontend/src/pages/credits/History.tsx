import BackLink from "../../components/molecules/BackLink";
import PageHeader from "../../components/molecules/PageHeader";
import StateMessage from "../../components/molecules/StateMessage";
import { useAsync } from "../../hooks/useAsync";
import { formatPrice, getHistory, REASON_LABEL } from "../../lib/credits";
import ClubShell from "../search/ClubShell";
import { intlLocale, t } from "../../i18n";

function History() {
  const history = useAsync(getHistory, "history");

  return (
    <ClubShell compactTop>
      <BackLink to="/credits">{t("Crédits")}</BackLink>
      <PageHeader title={t("Historique")} subtitle={t("Tes achats et tes dépenses de crédits (100 derniers mouvements).")} />
      {history.status === "loading" && <StateMessage>{t("Chargement…")}</StateMessage>}
      {history.status === "error" && <StateMessage alert>{t("Impossible de charger l'historique. Recharge la page.")}</StateMessage>}
      {history.status === "done" && history.data.length === 0 && <StateMessage>{t("Aucun mouvement pour le moment.")}</StateMessage>}
      {history.status === "done" && history.data.length > 0 && (
        <ul className="m-0 flex list-none flex-col overflow-hidden rounded-lg border border-line bg-surface-raised p-0">
          {history.data.map((t, i) => (
            <li key={t.id} className={`flex items-center justify-between gap-3 px-4 py-3 min-[900px]:px-5.5 ${i > 0 ? "border-t border-line" : ""}`}>
              <div className="min-w-0">
                <div className="text-[15px] font-bold">{REASON_LABEL[t.reason]}</div>
                <div className="text-[13px] text-ink-muted">
                  {new Date(t.createdAt).toLocaleString(intlLocale, { dateStyle: "medium", timeStyle: "short" })}
                  {t.paidCents !== null && ` · ${formatPrice(t.paidCents)}`}
                </div>
              </div>
              <span className={`flex-none font-display text-[18px] font-black ${t.amount > 0 ? "text-success" : "text-ink"}`}>
                {t.amount > 0 ? `+${t.amount}` : `−${Math.abs(t.amount)}`}
              </span>
            </li>
          ))}
        </ul>
      )}
    </ClubShell>
  );
}

export default History;
