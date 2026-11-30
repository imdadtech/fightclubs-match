import { Link } from "react-router-dom";
import Button from "../../atoms/Buttons";
import Pill from "../../atoms/Pill";
import { closestWeight, recordLabel } from "../../../lib/announcements";
import type { AnnouncementResponse } from "../../../lib/announcements";
import { fighterName, formatWeight, relativeTime } from "../../../lib/fighters";

const columns = "grid-cols-[1.1fr_1.2fr_190px_220px]";
const headers = ["Club", "Combattant proposé", "Compatibilité", ""];
const link = "font-bold text-red-deep underline hover:text-ink focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-ink";

interface ResponseListProps {
  responses: AnnouncementResponse[];
  weightClassKg: number;
  /** Réponses encore traitables (annonce active). */
  open: boolean;
  busyId: string | null;
  onAccept: (r: AnnouncementResponse) => void;
  onDecline: (r: AnnouncementResponse) => void;
  /** Fiche du combattant proposé (annonce SEEK uniquement). */
  onViewProfile?: (r: AnnouncementResponse) => void;
  /** Écran du contact débloqué d'une réponse acceptée. */
  contactTo: (r: AnnouncementResponse) => string;
}

const compatibility = (r: AnnouncementResponse) =>
  r.status === "DECLINED" ? (
    <Pill tone="muted">Déclinée</Pill>
  ) : r.status === "ACCEPTED" ? (
    <Pill tone="success">Acceptée</Pill>
  ) : r.compatibility === "very" ? (
    <Pill tone="success">✓ Très compatible</Pill>
  ) : (
    <Pill tone="tape">Compatible · à vérifier</Pill>
  );

/** « Déclinée · hier » */
const handledLabel = (r: AnnouncementResponse) =>
  `${r.status === "ACCEPTED" ? "Acceptée" : "Déclinée"} · ${relativeTime(r.respondedAt ?? r.createdAt).toLowerCase()}`;

/** Réponses reçues : une carte par réponse sur mobile, tableau sur desktop. Une réponse déclinée est à opacité 0,75. */
function ResponseList({ responses, weightClassKg, open, busyId, onAccept, onDecline, onViewProfile, contactTo }: ResponseListProps) {
  const who = (r: AnnouncementResponse) => `${fighterName(r.fighter)} · ${formatWeight(closestWeight(r.fighter, weightClassKg))}`;
  const pending = (r: AnnouncementResponse) => open && r.status === "PENDING";
  const actions = (r: AnnouncementResponse, desktop: boolean) => (
    <>
      <Button
        size="sm"
        disabled={busyId !== null}
        onClick={() => onAccept(r)}
        aria-label={`Accepter ${fighterName(r.fighter)} (${r.club.name})`}
        className={desktop ? "!min-h-10 flex-none !px-4 !text-[16px]" : "flex-1 !px-4.5 !text-[16px]"}
      >
        Accepter
      </Button>
      <Button
        size="sm"
        variant="secondary"
        flat
        disabled={busyId !== null}
        onClick={() => onDecline(r)}
        aria-label={`Décliner ${fighterName(r.fighter)} (${r.club.name})`}
        className={desktop ? "!min-h-10 flex-none !px-4 !text-[16px]" : "flex-1 !px-4.5 !text-[16px]"}
      >
        Décliner
      </Button>
    </>
  );

  return (
    <>
      <ul className="m-0 flex list-none flex-col gap-3.5 p-0 min-[900px]:hidden">
        {responses.map((r) => (
          <li key={r.id} className={`flex flex-col gap-2 rounded-lg bg-surface-raised p-3.5 shadow-soft ${r.status === "DECLINED" ? "opacity-75" : ""}`}>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12px] font-bold text-ink-muted">{r.club.name}</span>
              {r.isNew && r.status === "PENDING" ? (
                <Pill tone="blue">Nouvelle</Pill>
              ) : (
                <span className="text-[12px] text-ink-muted">{relativeTime(r.respondedAt ?? r.createdAt)}</span>
              )}
            </div>
            <div>
              <div className="font-display text-[16px] leading-5 font-extrabold">{who(r)}</div>
              <div className="text-[13px] text-ink-muted">{recordLabel(r.fighter)}</div>
            </div>
            <div>{compatibility(r)}</div>
            {onViewProfile && r.status !== "DECLINED" && (
              <button type="button" onClick={() => onViewProfile(r)} className={`min-h-6 cursor-pointer self-start border-0 bg-transparent p-0 text-[13px] ${link}`}>
                Voir la fiche
              </button>
            )}
            {pending(r) && <div className="flex gap-2">{actions(r, false)}</div>}
            {r.status === "ACCEPTED" && (
              <Link to={contactTo(r)} className={`self-start text-[13px] ${link}`}>
                Voir le contact
              </Link>
            )}
          </li>
        ))}
      </ul>

      <div className="hidden overflow-hidden rounded-lg bg-surface-raised shadow-soft min-[900px]:block">
        <div className={`grid ${columns} items-center gap-3 bg-surface-sunken px-6 py-3 text-[12px] font-bold tracking-[0.08em] text-ink-muted uppercase`}>
          {headers.map((h, i) => (
            <span key={i}>{h}</span>
          ))}
        </div>
        {responses.map((r) => (
          <div key={r.id} className={`grid ${columns} min-h-19 items-center gap-3 border-b border-line px-6 text-[15px] last:border-b-0`}>
            <div className="min-w-0">
              <strong>{r.club.name}</strong>
              {r.isNew && r.status === "PENDING" && (
                <div>
                  <Pill tone="blue">Nouvelle</Pill>
                </div>
              )}
            </div>
            <div className="min-w-0">
              {onViewProfile && r.status !== "DECLINED" ? (
                <button
                  type="button"
                  onClick={() => onViewProfile(r)}
                  title="Voir la fiche comparative"
                  className="cursor-pointer border-0 bg-transparent p-0 text-left font-sans text-[15px] font-bold text-ink hover:underline focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-ink"
                >
                  {who(r)}
                </button>
              ) : (
                <strong>{who(r)}</strong>
              )}
              <div className="text-[13px] text-ink-muted">{recordLabel(r.fighter)}</div>
            </div>
            <span>{compatibility(r)}</span>
            {pending(r) ? (
              <span className="flex gap-2">{actions(r, true)}</span>
            ) : r.status === "ACCEPTED" ? (
              <Link to={contactTo(r)} className={`text-[14px] ${link}`}>
                Voir le contact
              </Link>
            ) : (
              <span className="text-[14px] text-ink-muted">{handledLabel(r)}</span>
            )}
          </div>
        ))}
      </div>
    </>
  );
}

export default ResponseList;
