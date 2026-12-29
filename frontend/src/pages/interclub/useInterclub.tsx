import type { ReactNode } from "react";
import BackLink from "../../components/molecules/interclub/InterclubBack";
import StateMessage from "../../components/molecules/StateMessage";
import { useAsync } from "../../hooks/useAsync";
import { ApiError } from "../../lib/api";
import { getInterclub } from "../../lib/interclub";
import InterclubScreen from "./InterclubScreen";
import { t } from "../../i18n";

/** Charge un interclub ; tant qu'il n'est pas prêt, `fallback` est l'écran à afficher (chargement ou erreur). */
export function useInterclub(id: string, back: { to: string; label: string }) {
  const state = useAsync(() => getInterclub(id), id);
  let fallback: ReactNode = null;
  if (state.status !== "done") {
    const notFound = state.status === "error" && state.error instanceof ApiError && state.error.status === 404;
    fallback = (
      <InterclubScreen>
        <BackLink to={back.to}>{back.label}</BackLink>
        {state.status === "loading" ? (
          <StateMessage>{t("Chargement de l'interclub…")}</StateMessage>
        ) : (
          <StateMessage alert>{notFound ? t("Cet interclub n'existe pas.") : t("Impossible de charger l'interclub. Réessaie dans un instant.")}</StateMessage>
        )}
      </InterclubScreen>
    );
  }
  return { interclub: state.status === "done" ? state.data : null, fallback, reload: state.reload };
}
