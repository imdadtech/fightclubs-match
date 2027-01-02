import { useState } from "react";
import Button, { ButtonLink } from "../../components/atoms/Buttons";
import Chip from "../../components/atoms/Chip";
import EmptyState from "../../components/molecules/EmptyState";
import ChipGroup from "../../components/molecules/form/ChipGroup";
import NewsCard from "../../components/molecules/news/NewsCard";
import StateMessage from "../../components/molecules/StateMessage";
import { useAsync } from "../../hooks/useAsync";
import { DISCIPLINES } from "../../lib/fighters";
import { NEWS_CATEGORIES, NO_NEWS_FILTER, listNews } from "../../lib/news";
import type { NewsFilter } from "../../lib/news";
import { useAuth } from "../auth/useAuth";
import { t } from "../../i18n";

/** Charge les `count` premières pages du mur. */
async function loadPages(filter: NewsFilter, count: number) {
  const pages = await Promise.all(Array.from({ length: count }, (_, i) => listNews(filter, i + 1)));
  return { items: pages.flatMap((p) => p.items), hasMore: pages[count - 1].hasMore };
}

/**
 * Mur d'actualité de la boxe (accueil et espace club) ; un clic sur une carte ouvre le détail. `primaryPublish` :
 * « Publier » est le bouton principal, sauf sur l'accueil où « Mon espace » l'est déjà.
 */
function NewsSection({ primaryPublish = false }: { primaryPublish?: boolean }) {
  const { auth } = useAuth();
  const user = auth.status === "signed-in" ? auth.user : undefined;
  const [filter, setFilter] = useState<NewsFilter>(NO_NEWS_FILTER);
  const [count, setCount] = useState(1);
  const news = useAsync(() => loadPages(filter, count), `${filter.categories}|${filter.disciplines}|${filter.mine}|${count}`);
  const active = filter.categories.length + filter.disciplines.length;
  const filtering = active > 0;
  const clubId = user?.clubId;
  // Repliés par défaut : le mur doit montrer des informations dès l'arrivée.
  const [open, setOpen] = useState(false);

  const change = (next: NewsFilter) => {
    setCount(1);
    setFilter(next);
  };

  return (
    <section className="flex flex-col gap-5 min-[900px]:gap-7" aria-labelledby="news-title">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 id="news-title" className="m-0 font-display text-[clamp(32px,8vw,48px)] leading-[1.05] font-black tracking-[-0.02em]">{t("Actualités")}</h1>
          <p className="mt-2 mb-0 text-[16px] leading-6 text-ink-muted">{t("Tout ce qui se passe dans le monde de la boxe.")}</p>
        </div>
        {user && (
          <div className="flex flex-wrap items-center gap-3">
            {user.isAdmin && (
              <ButtonLink to="/actualites/admin" variant="secondary">
                {t("Administration")}
              </ButtonLink>
            )}
            {user.club && (
              <ButtonLink to="/actualites/nouvelle" variant={primaryPublish ? "primary" : "secondary"}>
                {t("Publier une information")}
              </ButtonLink>
            )}
          </div>
        )}
      </div>

      <div className="flex flex-col items-start gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" flat aria-expanded={open} onClick={() => setOpen(!open)}>
            {filtering ? t("Filtrer ({count})", { count: active }) : t("Filtrer")}
          </Button>
          {clubId && (
            <Chip active={filter.mine} onClick={() => change({ ...filter, mine: !filter.mine })}>
              {t("Créées par mon club")}
            </Chip>
          )}
        </div>
        {open && (
          <div className="flex w-full flex-col gap-3 rounded-lg bg-surface-raised p-4 shadow-soft min-[900px]:p-5" role="group" aria-label={t("Filtrer les actualités")}>
            <ChipGroup
              label={t("Catégorie")}
              options={NEWS_CATEGORIES.map((c) => c.label)}
              value={NEWS_CATEGORIES.filter((c) => filter.categories.includes(c.value)).map((c) => c.label)}
              onChange={(labels) => change({ ...filter, categories: NEWS_CATEGORIES.filter((c) => labels.includes(c.label)).map((c) => c.value) })}
            />
            <ChipGroup
              label={t("Discipline")}
              options={DISCIPLINES.map((d) => d.label)}
              value={DISCIPLINES.filter((d) => filter.disciplines.includes(d.value)).map((d) => d.label)}
              onChange={(labels) => change({ ...filter, disciplines: DISCIPLINES.filter((d) => labels.includes(d.label)).map((d) => d.value) })}
            />
            {filtering && (
              <Button variant="subtle" size="sm" className="self-start px-0" onClick={() => change({ ...NO_NEWS_FILTER, mine: filter.mine })}>
                {t("Réinitialiser les filtres")}
              </Button>
            )}
          </div>
        )}
      </div>

      {news.status === "loading" && <StateMessage>{t("Chargement des actualités…")}</StateMessage>}
      {news.status === "error" && <StateMessage alert>{t("Impossible de charger les actualités. Recharge la page.")}</StateMessage>}
      {news.status === "done" &&
        (news.data.items.length === 0 ? (
          <EmptyState>
            {filtering
              ? t("Aucune actualité ne correspond à ces filtres")
              : filter.mine
                ? t("Ton club n'a encore rien publié")
                : t("Aucune actualité pour le moment")}
          </EmptyState>
        ) : (
          <>
            <div className="grid grid-flow-row-dense grid-cols-1 gap-4 min-[640px]:grid-cols-2 min-[900px]:gap-6 min-[1200px]:grid-cols-3">
              {news.data.items.map((n, i) => (
                <NewsCard key={n.id} news={n} featured={i === 0 && n.pinned} own={!!clubId && n.club?.id === clubId} />
              ))}
            </div>
            {news.data.hasMore && (
              <Button variant="secondary" className="self-center" onClick={() => setCount(count + 1)}>
                {t("Voir plus d'actualités")}
              </Button>
            )}
          </>
        ))}
    </section>
  );
}

export default NewsSection;
