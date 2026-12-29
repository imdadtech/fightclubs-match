import { useState } from "react";
import Button, { ButtonLink } from "../../components/atoms/Buttons";
import EmptyState from "../../components/molecules/EmptyState";
import EventCard from "../../components/molecules/event/EventCard";
import EventFilters from "../../components/molecules/event/EventFilters";
import Modal from "../../components/molecules/Modal";
import StateMessage from "../../components/molecules/StateMessage";
import { useAsync } from "../../hooks/useAsync";
import { HIGHLIGHT_DAYS, NO_EVENT_FILTER, deleteEvent, filterEvents, listMyEvents } from "../../lib/events";
import type { ClubEvent, EventFilter } from "../../lib/events";
import EventScreen from "./EventScreen";
import { t } from "../../i18n";

/** Mes événements : programmés, mis en avant, puis terminés. Le club publie, modifie ou supprime les siens. */
function EventList() {
  const list = useAsync(listMyEvents, "mine");
  const [filter, setFilter] = useState<EventFilter>(NO_EVENT_FILTER);
  const [removing, setRemoving] = useState<ClubEvent | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const remove = async () => {
    if (!removing) return;
    setBusy(true);
    setFailed(false);
    try {
      await deleteEvent(removing.id);
      setRemoving(null);
      list.reload();
    } catch {
      setFailed(true);
    }
    setBusy(false);
  };

  const publish = (
    <ButtonLink
      to="/evenements/nouveau"
      size="lg"
      className="w-full px-8 whitespace-nowrap min-[900px]:w-auto"
    >
      {t("Publier un événement")}
    </ButtonLink>
  );

  return (
    <EventScreen mobileActions={publish}>
      <div className="flex items-end justify-between gap-6">
        <div>
          <h1 className="m-0 font-display text-[28px] leading-7.5 font-black min-[900px]:text-[44px] min-[900px]:leading-11 min-[900px]:tracking-[-0.02em]">
            {t("Événements")}
          </h1>
          <p className="mt-2 mb-0 text-[15px] leading-5.5 text-ink-muted min-[900px]:text-[17px] min-[900px]:leading-normal">
            {t("Les événements de ton club. Un gala ou un tournoi est mis en avant sur la page d'accueil du site {days} jours avant sa date, un stage dès sa publication.", { days: HIGHLIGHT_DAYS })}
          </p>
        </div>
        <div className="hidden flex-none min-[900px]:block">{publish}</div>
      </div>

      {list.status === "loading" && (
        <StateMessage>{t("Chargement de tes événements…")}</StateMessage>
      )}
      {list.status === "error" && (
        <StateMessage alert>
          {t("Impossible de charger tes événements. Recharge la page.")}
        </StateMessage>
      )}
      {list.status === "done" && list.data.length > 0 && <EventFilters value={filter} onChange={setFilter} />}
      {list.status === "done" &&
        (list.data.length === 0 ? (
          <EmptyState title={t("Aucun événement publié")} illustration="calendar">
            {t("Publie un gala, un tournoi ou un stage pour le faire connaître sur la page d'accueil.")}
          </EmptyState>
        ) : filterEvents(list.data, filter).length === 0 ? (
          <EmptyState title={t("Aucun événement ne correspond")} illustration="calendar">
            {t("Change ou réinitialise les filtres pour revoir tous tes événements.")}
          </EmptyState>
        ) : (
          <div className="grid grid-cols-1 gap-4 min-[640px]:grid-cols-2 min-[900px]:gap-6 min-[1200px]:grid-cols-3">
            {filterEvents(list.data, filter).map((e) => (
              <EventCard
                key={e.id}
                event={e}
                owner
                actions={
                  e.phase === "past" ? (
                    <Button
                      variant="subtle"
                      size="sm"
                      onClick={() => setRemoving(e)}
                    >
                      {t("Supprimer")}
                    </Button>
                  ) : (
                    <>
                      <ButtonLink
                        to={`/evenements/${e.id}/modifier`}
                        variant="secondary"
                        size="sm"
                        flat
                      >
                        {t("Modifier")}
                      </ButtonLink>
                      <Button
                        variant="subtle"
                        size="sm"
                        onClick={() => setRemoving(e)}
                      >
                        {t("Supprimer")}
                      </Button>
                    </>
                  )
                }
              />
            ))}
          </div>
        ))}

      <Modal
        open={removing !== null}
        onClose={() => (busy ? undefined : setRemoving(null))}
        title={t("Supprimer cet événement ?")}
        footer={
          <>
            <Button
              variant="subtle"
              disabled={busy}
              onClick={() => setRemoving(null)}
            >
              {t("Annuler")}
            </Button>
            <Button
              variant="secondary"
              disabled={busy}
              onClick={() => void remove()}
            >
              {busy ? t("Suppression…") : t("Supprimer")}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-3">
          <p className="m-0 text-[15px] leading-5.5">
            <strong>{removing?.title}</strong> {t("ne sera plus affiché nulle part. Cette opération est irréversible.")}
          </p>
          {failed && (
            <StateMessage alert>
              {t("La suppression a échoué. Réessaie dans un instant.")}
            </StateMessage>
          )}
        </div>
      </Modal>
    </EventScreen>
  );
}

export default EventList;
