import { useState } from "react";
import Button, { ButtonLink } from "../../components/atoms/Buttons";
import EmptyState from "../../components/molecules/EmptyState";
import EventCard from "../../components/molecules/event/EventCard";
import Modal from "../../components/molecules/Modal";
import StateMessage from "../../components/molecules/StateMessage";
import { useAsync } from "../../hooks/useAsync";
import { HIGHLIGHT_DAYS, deleteEvent, listMyEvents } from "../../lib/events";
import type { ClubEvent } from "../../lib/events";
import EventScreen from "./EventScreen";

/** Mes événements : programmés, mis en avant, puis terminés. Le club publie, modifie ou supprime les siens. */
function EventList() {
  const list = useAsync(listMyEvents, "mine");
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
      Publier un événement
    </ButtonLink>
  );

  return (
    <EventScreen mobileActions={publish}>
      <div className="flex items-end justify-between gap-6">
        <div>
          <h1 className="m-0 font-display text-[28px] leading-7.5 font-black min-[900px]:text-[44px] min-[900px]:leading-11 min-[900px]:tracking-[-0.02em]">
            Événements
          </h1>
          <p className="mt-2 mb-0 text-[15px] leading-5.5 text-ink-muted min-[900px]:text-[17px] min-[900px]:leading-normal">
            Les événements de ton club. Un gala ou un tournoi est mis en avant
            sur la page d'accueil du site {HIGHLIGHT_DAYS} jours avant sa date,
            un stage dès sa publication.
          </p>
        </div>
        <div className="hidden flex-none min-[900px]:block">{publish}</div>
      </div>

      {list.status === "loading" && (
        <StateMessage>Chargement de tes événements…</StateMessage>
      )}
      {list.status === "error" && (
        <StateMessage alert>
          Impossible de charger tes événements. Recharge la page.
        </StateMessage>
      )}
      {list.status === "done" &&
        (list.data.length === 0 ? (
          <EmptyState title="Aucun événement publié" illustration="calendar">
            Publie un gala, un tournoi ou un stage pour le faire connaître sur
            la page d'accueil.
          </EmptyState>
        ) : (
          <div className="grid grid-cols-1 gap-4 min-[640px]:grid-cols-2 min-[900px]:gap-6 min-[1200px]:grid-cols-3">
            {list.data.map((e) => (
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
                      Supprimer
                    </Button>
                  ) : (
                    <>
                      <ButtonLink
                        to={`/evenements/${e.id}/modifier`}
                        variant="secondary"
                        size="sm"
                        flat
                      >
                        Modifier
                      </ButtonLink>
                      <Button
                        variant="subtle"
                        size="sm"
                        onClick={() => setRemoving(e)}
                      >
                        Supprimer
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
        title="Supprimer cet événement ?"
        footer={
          <>
            <Button
              variant="subtle"
              disabled={busy}
              onClick={() => setRemoving(null)}
            >
              Annuler
            </Button>
            <Button
              variant="secondary"
              disabled={busy}
              onClick={() => void remove()}
            >
              {busy ? "Suppression…" : "Supprimer"}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-3">
          <p className="m-0 text-[15px] leading-5.5">
            <strong>{removing?.title}</strong> ne sera plus affiché nulle part.
            Cette opération est irréversible.
          </p>
          {failed && (
            <StateMessage alert>
              La suppression a échoué. Réessaie dans un instant.
            </StateMessage>
          )}
        </div>
      </Modal>
    </EventScreen>
  );
}

export default EventList;
