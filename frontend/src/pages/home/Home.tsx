import { useEffect, useState } from "react";
import SiteHeader from "../../components/templates/SiteHeader";
import EventCard from "../../components/molecules/event/EventCard";
import EventFilters from "../../components/molecules/event/EventFilters";
import EmptyState from "../../components/molecules/EmptyState";
import StateMessage from "../../components/molecules/StateMessage";
import { useAsync } from "../../hooks/useAsync";
import {
  NO_EVENT_FILTER,
  countNewImpressions,
  filterEvents,
  listFeaturedEvents,
} from "../../lib/events";
import type { EventFilter } from "../../lib/events";
import NewsSection from "../news/NewsSection";
import { t } from "../../i18n";

/** Page d'accueil publique : les actualités de la boxe, puis les événements mis en avant, du plus proche au plus lointain. */
function Home() {
  const events = useAsync(listFeaturedEvents, "featured");
  const [filter, setFilter] = useState<EventFilter>(NO_EVENT_FILTER);
  const visible =
    events.status === "done" ? filterEvents(events.data, filter) : [];
  const shown = visible.map((e) => e.id).join(",");

  // Chaque événement affiché (après filtres) compte une impression, une fois par session.
  useEffect(() => {
    if (shown) countNewImpressions(shown.split(","));
  }, [shown]);

  return (
    <div className="min-h-screen-app bg-canvas text-ink">
      <SiteHeader />

      <main className="mx-auto flex max-w-6xl flex-col gap-5 px-4 pt-3 pb-12 sm:px-8 min-[900px]:gap-7 min-[900px]:pt-8">
        <NewsSection />

        <div className="mt-4">
          <h2 className="m-0 font-display text-[clamp(28px,7vw,40px)] leading-[1.1] font-black tracking-[-0.02em] text-balance">
            {t("Événements à venir")}
          </h2>
          <p className="mt-2 mb-0 max-w-150 text-[16px] leading-6 text-ink-muted min-[900px]:text-[18px] min-[900px]:leading-7">
            {t("Galas, tournois et stages publiés par les clubs.")}
          </p>
        </div>

        {events.status === "loading" && (
          <StateMessage>{t("Chargement des événements…")}</StateMessage>
        )}
        {events.status === "error" && (
          <StateMessage alert>
            {t("Impossible de charger les événements. Recharge la page.")}
          </StateMessage>
        )}
        {events.status === "done" && events.data.length > 0 && (
          <EventFilters value={filter} onChange={setFilter} />
        )}
        {events.status === "done" &&
          (events.data.length === 0 ? (
            <EmptyState
              children={t("Rien à l'affiche cette semaine")}
              illustration="calendar"
            />
          ) : visible.length === 0 ? (
            <EmptyState
              children={t("Aucun événement ne correspond à ces filtres")}
              illustration="calendar"
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 min-[640px]:grid-cols-2 min-[900px]:gap-6 min-[1100px]:grid-cols-3">
              {visible.map((e) => (
                <EventCard key={e.id} event={e} />
              ))}
            </div>
          ))}
      </main>
    </div>
  );
}

export default Home;
