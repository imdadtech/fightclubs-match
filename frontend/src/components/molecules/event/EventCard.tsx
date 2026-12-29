import type { ReactNode } from "react";
import Pill from "../../atoms/Pill";
import { formatDay } from "../../../lib/announcements";
import { countdown, eventTypeLabel, impressionsLabel, phaseLabel, posterUrl } from "../../../lib/events";
import type { ClubEvent } from "../../../lib/events";
import { disciplineLabel } from "../../../lib/fighters";
import { t } from "../../../i18n";

interface EventCardProps {
  event: ClubEvent;
  /** Vue du club qui a publié l'événement : statut (programmé, mis en avant, terminé) au lieu du compte à rebours. */
  owner?: boolean;
  /** Actions sous la carte (modifier, supprimer). */
  actions?: ReactNode;
}

/** Carte d'événement : affiche, type, date, lieu, club organisateur, description et lien. */
function EventCard({ event: e, owner, actions }: EventCardProps) {
  const soon = countdown(e.eventDate);
  return (
    <article className={`flex min-w-0 flex-col overflow-hidden rounded-lg bg-surface-raised shadow-soft ${e.phase === "past" ? "opacity-75" : ""}`}>
      {e.hasPoster ? (
        <img src={posterUrl(e)} alt={t("Affiche : {title}", { title: e.title })} loading="lazy" className="aspect-4/3 w-full bg-surface-sunken object-cover" />
      ) : (
        <div
          aria-hidden="true"
          className="grid aspect-16/7 w-full place-items-center bg-ink font-display text-[26px] font-black tracking-[0.08em] text-canvas uppercase"
        >
          {eventTypeLabel(e.type)}
        </div>
      )}
      <div className="flex flex-1 flex-col gap-2 p-3.5 min-[900px]:gap-2.5 min-[900px]:p-5">
        <div className="flex flex-wrap items-center gap-1.5">
          <Pill tone="blue">{eventTypeLabel(e.type)}</Pill>
          {e.disciplines.map((d) => (
            <Pill key={d} tone="neutral">
              {disciplineLabel(d)}
            </Pill>
          ))}
          {!owner && soon && <Pill tone={soon === t("Aujourd'hui") || soon === t("Demain") ? "red" : "tape"}>{soon}</Pill>}
          {owner && <Pill tone={e.phase === "live" ? "success" : e.phase === "past" ? "muted" : "tape"}>{phaseLabel(e)}</Pill>}
          {owner && e.impressions !== undefined && <Pill tone="neutral">{impressionsLabel(e.impressions)}</Pill>}
        </div>
        <h2 className="m-0 font-display text-[20px] leading-6 font-extrabold min-[900px]:text-[22px] min-[900px]:leading-6.5">{e.title}</h2>
        <div className="text-[14px] leading-5 text-ink-muted min-[900px]:text-[15px] min-[900px]:leading-5.5">
          <strong className="text-ink">{formatDay(e.eventDate, true)}</strong> · {e.place}
          <br />
          {e.club.name} · {e.club.city}
        </div>
        {e.description && <p className="m-0 line-clamp-5 text-[14px] leading-5 whitespace-pre-line min-[900px]:text-[15px] min-[900px]:leading-5.5">{e.description}</p>}
        {e.link && (
          <a
            href={e.link}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center self-start text-[15px] font-bold text-red-deep underline hover:text-ink focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-ink"
          >
            {t("Plus d'infos")}
          </a>
        )}
        {actions && <div className="mt-auto flex flex-wrap items-center gap-2.5 pt-1">{actions}</div>}
      </div>
    </article>
  );
}

export default EventCard;
