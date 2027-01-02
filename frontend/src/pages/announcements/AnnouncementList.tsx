import { useState } from "react";
import { useLocation } from "react-router-dom";
import { ButtonLink } from "../../components/atoms/Buttons";
import AnnouncementList from "../../components/molecules/announcement/AnnouncementList";
import BackLink from "../../components/molecules/interclub/InterclubBack";
import MyInterclubCalls from "../../components/molecules/announcement/MyInterclubCalls";
import StateMessage from "../../components/molecules/StateMessage";
import { useAsync } from "../../hooks/useAsync";
import { listAnnouncements } from "../../lib/announcements";
import { listMyCalls } from "../../lib/interclubCalls";
import AnnouncementScreen from "./AnnouncementScreen";
import { t } from "../../i18n";

type Tab = "active" | "closed";

const tabClass = (active: boolean) =>
  "flex min-h-11 flex-1 cursor-pointer items-center justify-center rounded-pill border-2 px-2 font-sans text-[13px] font-semibold " +
  "min-[900px]:flex-none min-[900px]:px-4.5 min-[900px]:text-[14px] " +
  "focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-ink " +
  (active ? "border-ink bg-ink text-canvas" : "border-line-strong bg-surface-raised text-ink");

/** Mes annonces : onglets Actives / Clôturées, cartes (mobile) ou tableau (desktop). */
function AnnouncementListPage() {
  const location = useLocation();
  const [tab, setTab] = useState<Tab>((location.state as { tab?: Tab } | null)?.tab ?? "active");
  const list = useAsync(() => listAnnouncements(tab), tab);
  // Les annonces d'interclub comptent dans les mêmes onglets.
  const calls = useAsync(listMyCalls, "interclub-calls");
  const allCalls = calls.status === "done" ? calls.data : [];
  const callsByTab = { active: allCalls.filter((c) => c.status === "ACTIVE"), closed: allCalls.filter((c) => c.status === "CLOSED") };
  const counts = list.status === "done" ? list.data.counts : undefined;
  const publish = (
    <ButtonLink to="/annonces/nouvelle" size="lg" className="w-full px-8 whitespace-nowrap min-[900px]:w-auto">
      {t("Publier une annonce")}
    </ButtonLink>
  );

  return (
    <AnnouncementScreen mobileActions={publish}>
      <div className="min-[900px]:hidden">
        <BackLink to="/adversaires">{t("Accueil")}</BackLink>
      </div>
      <div className="flex items-end justify-between gap-6">
        <div>
          <h1 className="m-0 font-display text-[28px] leading-7.5 font-black min-[900px]:text-[44px] min-[900px]:leading-11 min-[900px]:tracking-[-0.02em]">
            {t("Mes annonces")}
          </h1>
          <p className="mt-2 mb-0 text-[15px] leading-5.5 text-ink-muted min-[900px]:text-[17px] min-[900px]:leading-normal">
            {t("Les annonces que ton club a publiées")}<span className="hidden min-[900px]:inline"> {t("et les réponses reçues")}</span>.
          </p>
        </div>
        <div className="hidden flex-none min-[900px]:block">{publish}</div>
      </div>

      <div className="flex gap-2" role="tablist" aria-label={t("Statut des annonces")}>
        {(["active", "closed"] as const).map((value) => (
          <button key={value} type="button" role="tab" aria-selected={tab === value} onClick={() => setTab(value)} className={tabClass(tab === value)}>
            {value === "active" ? t("Actives") : t("Clôturées")}
            {counts && ` · ${counts[value] + callsByTab[value].length}`}
          </button>
        ))}
      </div>

      {list.status === "loading" && <StateMessage>{t("Chargement de tes annonces…")}</StateMessage>}
      {list.status === "error" && <StateMessage alert>{t("Impossible de charger tes annonces. Recharge la page.")}</StateMessage>}
      {list.status === "done" &&
        (list.data.items.length === 0 ? (
          callsByTab[tab].length === 0 && <StateMessage>
            {tab === "active"
              ? t("Aucune annonce active. Publie une annonce pour trouver un adversaire auprès des clubs compatibles.")
              : t("Aucune annonce clôturée.")}
          </StateMessage>
        ) : (
          <AnnouncementList announcements={list.data.items} />
        ))}

      <MyInterclubCalls state={calls} items={callsByTab[tab]} onChange={calls.reload} />

      <p className="m-0 text-[13px] leading-4.75 text-ink-muted min-[900px]:text-[14px] min-[900px]:leading-normal">
        {t("Les annonces s’arrêtent automatiquement le jour du combat, du sparring ou de l'interclub.")}
      </p>
    </AnnouncementScreen>
  );
}

export default AnnouncementListPage;
