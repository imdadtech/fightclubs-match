import { useParams } from "react-router-dom";
import { ButtonLink } from "../../components/atoms/Buttons";
import Pill from "../../components/atoms/Pill";
import BackLink from "../../components/molecules/interclub/InterclubBack";
import StateMessage from "../../components/molecules/StateMessage";
import { useAsync } from "../../hooks/useAsync";
import { formatDay } from "../../lib/announcements";
import { ApiError } from "../../lib/api";
import { disciplineLabel } from "../../lib/fighters";
import { authorName, categoryLabel, getNews, newsImageUrl } from "../../lib/news";
import NewsFrame from "./NewsFrame";
import { t } from "../../i18n";

/** Détail d'une information, avec sa propre adresse (partageable). */
function NewsDetail() {
  const { id = "" } = useParams();
  const loaded = useAsync(() => getNews(id), id);
  const n = loaded.status === "done" ? loaded.data : undefined;
  const notFound = loaded.status === "error" && loaded.error instanceof ApiError && loaded.error.status === 404;

  return (
    <NewsFrame>
      <BackLink to="/actualites">{t("Actualités")}</BackLink>
      {loaded.status === "loading" && <StateMessage>{t("Chargement des actualités…")}</StateMessage>}
      {loaded.status === "error" && (
        <StateMessage alert>{notFound ? t("Cette information n'existe plus.") : t("Impossible de charger les actualités. Recharge la page.")}</StateMessage>
      )}
      {n && (
        <article className="flex w-full max-w-190 flex-col gap-4">
          {n.hidden && <StateMessage alert>{t("Cette information est masquée par l'équipe FightClubs : le public ne la voit pas.")}</StateMessage>}
          <div className="flex flex-wrap items-center gap-1.5">
            <Pill tone="blue">{categoryLabel(n.category)}</Pill>
            {n.disciplines.map((d) => (
              <Pill key={d} tone="neutral">
                {disciplineLabel(d)}
              </Pill>
            ))}
          </div>
          <h1 className="m-0 font-display text-[clamp(28px,6vw,44px)] leading-[1.1] font-black tracking-[-0.02em] text-balance">{n.title}</h1>
          <div className="text-[14px] leading-5 text-ink-muted">
            {formatDay(n.publishedAt, true)} · {authorName(n)}
            {n.club && ` · ${n.club.city}`}
          </div>
          {n.hasImage && <img src={newsImageUrl(n)} alt="" className="max-h-130 w-full rounded-lg bg-surface-sunken object-contain" />}
          <p className="m-0 text-[18px] leading-7 font-semibold">{n.summary}</p>
          <p className="m-0 text-[16px] leading-6.5 break-words whitespace-pre-line">{n.body}</p>
          {n.link && (
            <a
              href={n.link}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center self-start text-[15px] font-bold text-red-deep underline hover:text-ink focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-ink"
            >
              {t("Plus d'infos")}
            </a>
          )}
          {n.canEdit && (
            <ButtonLink to={`/actualites/${n.id}/modifier`} variant="secondary" className="self-start">
              {t("Modifier")}
            </ButtonLink>
          )}
        </article>
      )}
    </NewsFrame>
  );
}

export default NewsDetail;
