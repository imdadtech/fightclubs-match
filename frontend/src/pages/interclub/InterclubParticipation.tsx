import { useState } from "react";
import { useParams } from "react-router-dom";
import BackLink from "../../components/molecules/interclub/InterclubBack";
import LineupForm from "../../components/molecules/interclub/LineupForm";
import ScreenTitle from "../../components/molecules/interclub/ScreenTitle";
import StateMessage from "../../components/molecules/StateMessage";
import { useAsync } from "../../hooks/useAsync";
import { formatDate } from "../../lib/interclub";
import { getParticipation, updateParticipation } from "../../lib/lineup";
import InterclubScreen from "./InterclubScreen";
import { t } from "../../i18n";

/** Mes boxeurs pour un interclub : le mien, ou celui d'un club qui m'invite. */
function InterclubParticipation() {
  const { participantId = "" } = useParams();
  const load = useAsync(() => getParticipation(participantId), participantId);
  const [saved, setSaved] = useState(false);
  const p = load.status === "done" ? load.data : undefined;
  const back = p?.own ? `/interclubs/${p.interclubId}/boxeurs` : "/interclubs";

  return (
    <InterclubScreen>
      <BackLink to={back}>{p?.own ? t("Boxeurs") : t("Interclubs")}</BackLink>
      {load.status === "loading" && <StateMessage>{t("Chargement…")}</StateMessage>}
      {load.status === "error" && <StateMessage alert>{t("Cet interclub est introuvable.")}</StateMessage>}
      {p && (
        <>
          <ScreenTitle
            title={t("Mes boxeurs")}
            subtitle={p.name}
            desktopSubtitle={`${p.name} · ${formatDate(p.date)} · ${p.organizer}`}
          />
          {saved && <StateMessage>{t("Sélection enregistrée.")}</StateMessage>}
          {p.open ? (
            <div className="rounded-lg bg-surface-raised p-3.5 shadow-soft min-[900px]:max-w-190 min-[900px]:p-5">
              <LineupForm
                initial={[...p.fighterIds, ...p.memberIds]}
                submitLabel={t("Enregistrer ma sélection")}
                onSubmit={async (boxers) => {
                  setSaved(false);
                  await updateParticipation(participantId, boxers);
                  setSaved(true);
                }}
              />
            </div>
          ) : (
            <StateMessage>{t("La sélection n'est plus modifiable.")}</StateMessage>
          )}
        </>
      )}
    </InterclubScreen>
  );
}

export default InterclubParticipation;
