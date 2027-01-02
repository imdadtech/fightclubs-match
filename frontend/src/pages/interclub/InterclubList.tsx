import { Link } from "react-router-dom";
import { ButtonLink } from "../../components/atoms/Buttons";
import EmptyState from "../../components/molecules/EmptyState";
import ScreenTitle from "../../components/molecules/interclub/ScreenTitle";
import StateMessage from "../../components/molecules/StateMessage";
import { useAsync } from "../../hooks/useAsync";
import { formatDate, listInterclubs } from "../../lib/interclub";
import { listInvitations } from "../../lib/lineup";
import InterclubScreen from "./InterclubScreen";
import { plural, t } from "../../i18n";

/** Les interclubs organisés par le club : point d'entrée de la barre latérale. */
function InterclubList() {
  const list = useAsync(listInterclubs, "interclubs");
  const invitations = useAsync(listInvitations, "invitations");
  const invited = invitations.status === "done" ? invitations.data : [];

  return (
    <InterclubScreen
      mobileActions={
        <ButtonLink to="/interclubs/nouveau" size="lg" className="w-full px-8">
          {t("Nouvel interclub")}
        </ButtonLink>
      }
    >
      <div className="min-[900px]:flex min-[900px]:items-end min-[900px]:justify-between min-[900px]:gap-6">
        <ScreenTitle title={t("Interclubs")} subtitle={t("Réunis les boxeurs de plusieurs clubs et valide des sparrings équilibrés.")} />
        <div className="hidden flex-none min-[900px]:block">
          <ButtonLink to="/interclubs/nouveau" size="lg" className="px-8 whitespace-nowrap">
            {t("Nouvel interclub")}
          </ButtonLink>
        </div>
      </div>

      {invitations.status === "error" && <StateMessage alert>{t("Impossible de charger tes invitations. Recharge la page.")}</StateMessage>}
      {invited.length > 0 && (
        <section className="flex flex-col gap-2.5 min-[900px]:max-w-190">
          <h2 className="m-0 font-display text-[20px] leading-6 font-extrabold">{t("Clubs qui t'invitent")}</h2>
          <ul className="m-0 flex list-none flex-col gap-3 p-0">
            {invited.map((i) => (
              <li key={i.participantId}>
                <Link
                  to={`/interclubs/participations/${i.participantId}`}
                  className="flex items-center gap-3 rounded-lg border-t-4 border-corner-blue bg-blue-tint px-3.5 py-3 text-ink no-underline hover:text-ink focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-ink min-[900px]:px-5.5"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block font-display text-[17px] leading-5.5 font-extrabold">{i.name}</span>
                    <span className="block text-[13px] text-ink-muted">
                      {i.organizer} · {formatDate(i.date)} · {plural(i.boxerCount, "{n} boxeur choisi", "{n} boxeurs choisis")}
                    </span>
                  </span>
                  <span className="flex-none text-[13px] font-bold text-red-deep">{i.boxerCount > 0 ? t("Modifier") : t("Choisir mes boxeurs")}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {list.status === "loading" && <StateMessage>{t("Chargement de tes interclubs…")}</StateMessage>}
      {list.status === "error" && <StateMessage alert>{t("Impossible de charger tes interclubs. Recharge la page.")}</StateMessage>}
      {list.status === "done" && list.data.length === 0 && invited.length === 0 && (
        <EmptyState title={t("Aucun interclub")}>{t("Crée ton premier interclub pour préparer des sparrings avec d'autres clubs.")}</EmptyState>
      )}
      {list.status === "done" && list.data.length > 0 && (
        <ul className="m-0 flex list-none flex-col gap-3.5 p-0 min-[900px]:max-w-190 min-[900px]:gap-3">
          {list.data.map((i) => (
            <li key={i.id}>
              <Link
                to={`/interclubs/${i.id}/boxeurs`}
                className="flex items-center gap-3 rounded-lg bg-surface-raised px-3.5 py-3 text-ink no-underline shadow-soft hover:text-ink focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-ink min-[900px]:px-5.5 min-[900px]:py-4.5"
              >
                <span className="min-w-0 flex-1">
                  <span className="block font-display text-[17px] leading-5.5 font-extrabold min-[900px]:text-[19px]">{i.name}</span>
                  <span className="block text-[13px] text-ink-muted">
                    {formatDate(i.date)} · {plural(i.clubs.length, "{n} club", "{n} clubs")} · {plural(i.clubs.reduce((n, c) => n + c.boxerCount, 0), "{n} boxeur", "{n} boxeurs")}
                  </span>
                </span>
                <span className="flex-none text-[13px] font-bold text-red-deep">{t("Ouvrir")}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </InterclubScreen>
  );
}

export default InterclubList;
