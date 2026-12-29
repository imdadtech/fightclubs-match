import { Link } from "react-router-dom";
import AnnouncementPills from "./AnnouncementPills";
import { announcementTitle, formatDay, responsesLabel } from "../../../lib/announcements";
import type { Announcement } from "../../../lib/announcements";
import { disciplineLabel } from "../../../lib/fighters";
import { t } from "../../../i18n";

const columns = "grid-cols-[1fr_170px_200px_150px_70px]";
const headers = [t("Annonce"), t("Date · lieu"), t("Statut"), t("Réponses"), ""];
const focus = "focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-ink";

function Responses({ announcement, className = "" }: { announcement: Announcement; className?: string }) {
  const { text, fresh } = responsesLabel(announcement);
  return <span className={`font-bold ${fresh ? "text-corner-blue" : "text-ink"} ${className}`}>{text}</span>;
}

/** Mes annonces : cartes cliquables sur mobile, tableau sur desktop. Une annonce clôturée est à opacité 0,75. */
function AnnouncementList({ announcements }: { announcements: Announcement[] }) {
  return (
    <>
      <ul className="m-0 flex list-none flex-col gap-3.5 p-0 min-[900px]:hidden">
        {announcements.map((a) => (
          <li key={a.id}>
            <Link
              to={`/annonces/${a.id}`}
              className={`flex flex-col gap-2 rounded-lg bg-surface-raised p-3.5 text-ink no-underline shadow-soft hover:text-ink ${focus} ${
                a.status === "CLOSED" ? "opacity-75" : ""
              }`}
            >
              <AnnouncementPills announcement={a} />
              <span className="font-display text-[16px] leading-5 font-extrabold">{announcementTitle(a)}</span>
              <span className="text-[13px] leading-4.5 text-ink-muted">
                {disciplineLabel(a.discipline)} · {formatDay(a.fightDate)} · {a.place}
              </span>
              <Responses announcement={a} className="text-[13px]" />
            </Link>
          </li>
        ))}
      </ul>

      <div className="hidden overflow-hidden rounded-lg bg-surface-raised shadow-soft min-[900px]:block">
        <div className={`grid ${columns} items-center gap-3 bg-surface-sunken px-6 py-3 text-[12px] font-bold tracking-[0.08em] text-ink-muted uppercase`}>
          {headers.map((h, i) => (
            <span key={i}>{h}</span>
          ))}
        </div>
        {announcements.map((a) => (
          <div
            key={a.id}
            className={`grid ${columns} min-h-15 items-center gap-3 border-b border-line px-6 text-[15px] last:border-b-0 ${a.status === "CLOSED" ? "opacity-75" : ""}`}
          >
            <div className="min-w-0">
              <strong>{announcementTitle(a)}</strong>
              <div className="text-[13px] text-ink-muted">{disciplineLabel(a.discipline)}</div>
            </div>
            <span>
              {formatDay(a.fightDate)}
              <br />
              <span className="text-[13px] text-ink-muted">{a.place}</span>
            </span>
            <AnnouncementPills announcement={a} />
            <Responses announcement={a} />
            <Link
              to={`/annonces/${a.id}`}
              aria-label={t("Ouvrir l'annonce {title}", { title: announcementTitle(a) })}
              className={`inline-flex min-h-11 items-center text-[15px] font-bold text-red-deep underline hover:text-ink ${focus}`}
            >
              {t("Ouvrir")}
            </Link>
          </div>
        ))}
      </div>
    </>
  );
}

export default AnnouncementList;
