import { useNavigate, useParams } from "react-router-dom";
import BackLink from "../../components/molecules/BackLink";
import StateMessage from "../../components/molecules/StateMessage";
import { useAsync } from "../../hooks/useAsync";
import { ApiError } from "../../lib/api";
import { getOwnFighter, updateFighter } from "../../lib/fighters";
import ClubShell from "../search/ClubShell";
import { useSearch } from "../search/useSearch";
import FighterFormFlow from "./FighterFormFlow";
import { formFromFighter } from "./fighterForm";
import { t } from "../../i18n";

/** Le club modifie la fiche d'un de ses combattants, puis revient à la liste. */
function EditFighter() {
  const { id = "" } = useParams();
  const { refresh } = useSearch();
  const navigate = useNavigate();
  const fighter = useAsync(() => getOwnFighter(id), id);

  if (fighter.status !== "done") {
    return (
      <ClubShell compactTop>
        <BackLink to="/profil">{t("Mes combattants")}</BackLink>
        {fighter.status === "loading" ? (
          <StateMessage>{t("Chargement de la fiche…")}</StateMessage>
        ) : (
          <StateMessage alert>
            {fighter.error instanceof ApiError && fighter.error.status === 404
              ? t("Ce combattant n'existe pas.")
              : t("Impossible de charger la fiche. Réessaie dans un instant.")}
          </StateMessage>
        )}
      </ClubShell>
    );
  }

  return (
    <FighterFormFlow
      variant="club"
      edit
      initial={formFromFighter(fighter.data)}
      onSubmit={async (input) => {
        await updateFighter(id, input);
        await refresh();
        navigate("/profil");
      }}
    />
  );
}

export default EditFighter;
