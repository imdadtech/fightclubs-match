import { Link } from "react-router-dom";
import Pill from "../../atoms/Pill";
import { formatDay } from "../../../lib/announcements";
import { disciplineLabel } from "../../../lib/fighters";
import { authorName, categoryLabel, newsImageUrl } from "../../../lib/news";
import type { NewsSummary } from "../../../lib/news";
import { t } from "../../../i18n";

/**
 * Résumé d'une information sur le mur ; toute la carte mène au détail. `featured` : en grand, en tête de grille.
 * `own` : publiée par le club connecté.
 */
function NewsCard({ news: n, featured, own }: { news: NewsSummary; featured?: boolean; own?: boolean }) {
  return (
    <Link
      to={`/actualites/${n.id}`}
      className={
        "group flex min-w-0 flex-col overflow-hidden rounded-lg bg-surface-raised text-ink no-underline shadow-soft hover:text-ink " +
        "focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-ink " +
        (featured ? "min-[640px]:col-span-2 min-[640px]:row-span-2" : "")
      }
    >
      {n.hasImage ? (
        <img
          src={newsImageUrl(n)}
          alt=""
          loading="lazy"
          className={`w-full bg-surface-sunken object-cover ${featured ? "aspect-16/9 min-[640px]:min-h-0 min-[640px]:flex-1" : "aspect-16/9"}`}
        />
      ) : (
        <div
          aria-hidden="true"
          className={
            "grid w-full place-items-center bg-ink px-3 text-center font-display font-black tracking-[0.08em] text-canvas uppercase " +
            (featured ? "aspect-16/7 text-[28px] min-[640px]:min-h-0 min-[640px]:flex-1" : "aspect-16/7 text-[20px]")
          }
        >
          {categoryLabel(n.category)}
        </div>
      )}
      <div className="flex flex-col gap-2 p-3.5 min-[900px]:p-5">
        <div className="flex flex-wrap items-center gap-1.5">
          {own && <Pill tone="success">{t("Ta publication")}</Pill>}
          {n.hidden && <Pill tone="muted">{t("Masquée")}</Pill>}
          <Pill tone="blue">{categoryLabel(n.category)}</Pill>
          {n.pinned && <Pill tone="tape">{t("À la une")}</Pill>}
          {n.disciplines.map((d) => (
            <Pill key={d} tone="neutral">
              {disciplineLabel(d)}
            </Pill>
          ))}
        </div>
        <h2
          className={`m-0 font-display font-extrabold underline-offset-4 group-hover:underline ${featured ? "text-[24px] leading-7 min-[900px]:text-[30px] min-[900px]:leading-8.5" : "text-[20px] leading-6"}`}
        >
          {n.title}
        </h2>
        <p className="m-0 line-clamp-3 text-[14px] leading-5 min-[900px]:text-[15px] min-[900px]:leading-5.5">{n.summary}</p>
        <div className="text-[13px] leading-4.5 text-ink-muted">
          {formatDay(n.publishedAt, true)} · {authorName(n)}
        </div>
      </div>
    </Link>
  );
}

export default NewsCard;
