import LanguageSelect from "../../components/molecules/LanguageSelect";
import { useEffect, useState } from "react";
import { ButtonLink } from "../../components/atoms/Buttons";
import AppLogo from "../../components/atoms/AppLogo";
import HamburgerMenu from "../../components/molecules/HamburgerMenu";
import type { MenuItem } from "../../components/molecules/HamburgerMenu";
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
import { useAuth } from "../auth/useAuth";
import { t } from "../../i18n";

/** Page d'accueil publique : les événements des clubs mis en avant, du plus proche au plus lointain. */
function Home() {
  const { auth } = useAuth();
  const events = useAsync(listFeaturedEvents, "featured");
  const [filter, setFilter] = useState<EventFilter>(NO_EVENT_FILTER);
  const signedIn = auth.status === "signed-in";
  // Mêmes liens que l'en-tête desktop ; sur petit écran, ils tiennent dans le menu hamburger.
  const menuItems: MenuItem[] = [
    { to: "/guide", label: t("Guide") },
    ...(signedIn
      ? [{ to: "/profil", label: t("Mon espace"), primary: true }]
      : [
          { to: "/login", label: t("Se connecter") },
          { to: "/onboarding", label: t("S'inscrire"), primary: true },
        ]),
  ];
  const visible =
    events.status === "done" ? filterEvents(events.data, filter) : [];
  const shown = visible.map((e) => e.id).join(",");

  // Chaque événement affiché (après filtres) compte une impression, une fois par session.
  useEffect(() => {
    if (shown) countNewImpressions(shown.split(","));
  }, [shown]);

  return (
    <div className="min-h-screen-app bg-canvas text-ink">
      <header className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-4 sm:px-8 sm:py-6">
        <AppLogo className="text-[22px] sm:text-[26px]" />
        {auth.status !== "loading" && (
          <>
            <div className="hidden items-center gap-3 sm:flex">
              <LanguageSelect />
              <ButtonLink
                to="/guide"
                variant="subtle"
                size="sm"
                className="px-2 whitespace-nowrap"
              >
                {t("Guide")}
              </ButtonLink>
              {signedIn ? (
                <ButtonLink to="/profil" size="sm">
                  {t("Mon espace")}
                </ButtonLink>
              ) : (
                <>
                  <ButtonLink
                    to="/login"
                    variant="subtle"
                    size="sm"
                    className="px-2 whitespace-nowrap"
                  >
                    {t("Se connecter")}
                  </ButtonLink>
                  <ButtonLink
                    to="/onboarding"
                    size="sm"
                    className="px-3.5 whitespace-nowrap"
                  >
                    {t("S'inscrire")}
                  </ButtonLink>
                </>
              )}
            </div>
            <HamburgerMenu className="sm:hidden" items={menuItems} />
          </>
        )}
      </header>

      <main className="mx-auto flex max-w-6xl flex-col gap-5 px-4 pt-3 pb-12 sm:px-8 min-[900px]:gap-7 min-[900px]:pt-8">
        <div>
          <h1 className="m-0 font-display text-[clamp(32px,8vw,52px)] leading-[1.05] font-black tracking-[-0.02em] text-balance">
            {t("Événements à venir")}
          </h1>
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
