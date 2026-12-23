import type { ReactNode } from "react";
import BackLink from "../../components/molecules/interclub/InterclubBack";
import EmptyState from "../../components/molecules/EmptyState";
import StateMessage from "../../components/molecules/StateMessage";
import { useAsync } from "../../hooks/useAsync";
import { ApiError } from "../../lib/api";
import { getAnnouncement } from "../../lib/announcements";
import AnnouncementScreen from "./AnnouncementScreen";

/** Charge une de mes annonces ; tant qu'elle n'est pas prête, `fallback` est l'écran à afficher (chargement ou erreur). */
export function useAnnouncement(id: string, back: { to: string; label: string }) {
  const state = useAsync(() => getAnnouncement(id), id);
  let fallback: ReactNode = null;
  if (state.status !== "done") {
    const notFound = state.status === "error" && state.error instanceof ApiError && state.error.status === 404;
    fallback = (
      <AnnouncementScreen>
        <BackLink to={back.to}>{back.label}</BackLink>
        {state.status === "loading" ? (
          <StateMessage>Chargement de l'annonce…</StateMessage>
        ) : notFound ? (
          <EmptyState title="Cette annonce n'existe pas." illustration="missing" />
        ) : (
          <StateMessage alert>Impossible de charger l'annonce. Réessaie dans un instant.</StateMessage>
        )}
      </AnnouncementScreen>
    );
  }
  return { announcement: state.status === "done" ? state.data : null, fallback, reload: state.reload };
}
