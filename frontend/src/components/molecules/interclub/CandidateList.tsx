import Pill from "../../atoms/Pill";
import ExperienceAlert from "./ExperienceAlert";
import Verdict from "./Verdict";
import { formatFights, formatGap, formatKg, fullName, shortClubName, sexLabel } from "../../../lib/interclub";
import type { Candidate, CandidateStatus } from "../../../lib/interclub";
import { plural, t } from "../../../i18n";

const columns = "grid-cols-[40px_1.4fr_80px_90px_190px_190px]";
const headers = ["", t("Adversaire possible"), t("Poids"), t("Combats"), t("Compatibilité"), t("Statut")];

const statusLabel = (c: Candidate) =>
  ({
    FREE: t("Sans adversaire"),
    CURRENT: t("Sparring actuel"),
    PAIRED: t("Déjà opposés"),
    BUSY: plural(c.sparringCount, "Déjà {n} sparring", "Déjà {n} sparrings"),
  })[c.status satisfies CandidateStatus];

function Radio({ checked }: { checked: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`grid h-5.5 w-5.5 flex-none place-items-center rounded-full border-2 bg-surface-raised ${checked ? "border-ink" : "border-line-strong"}`}
    >
      {checked && <span className="h-2.5 w-2.5 rounded-full bg-corner-red" />}
    </span>
  );
}

interface CandidateListProps {
  candidates: Candidate[];
  selectedId: string | null;
  onSelect: (boxerId: string) => void;
}

const rowClass = "w-full cursor-pointer bg-transparent p-0 text-left font-sans text-ink focus-visible:outline-3 focus-visible:outline-offset-[-3px] focus-visible:outline-ink disabled:cursor-not-allowed disabled:opacity-50";

/**
 * Choix de l'adversaire : une ligne par boxeur (cases rondes). Un boxeur peut avoir plusieurs sparrings ; seul celui
 * déjà opposé au boxeur sujet est grisé.
 */
function CandidateList({ candidates, selectedId, onSelect }: CandidateListProps) {
  const props = (c: Candidate) => ({
    type: "button" as const,
    role: "radio" as const,
    "aria-checked": c.boxer.id === selectedId,
    disabled: c.status === "PAIRED",
    onClick: () => onSelect(c.boxer.id),
  });
  const statusPill = (c: Candidate) => <Pill tone={c.status === "PAIRED" ? "muted" : "neutral"}>{statusLabel(c)}</Pill>;

  return (
    <div role="radiogroup" aria-label={t("Adversaire possible")}>
      <div className="hidden overflow-hidden rounded-lg bg-surface-raised shadow-soft min-[900px]:block">
        <div
          aria-hidden="true"
          className={`grid ${columns} items-center gap-3 bg-surface-sunken px-6 py-3 text-[12px] font-bold tracking-[0.08em] text-ink-muted uppercase`}
        >
          {headers.map((h, i) => (
            <span key={i}>{h}</span>
          ))}
        </div>
        {candidates.map((c) => (
          <button
            key={c.boxer.id}
            {...props(c)}
            className={`${rowClass} grid ${columns} min-h-17.5 items-center gap-3 border-b border-line px-6 text-[15px] last:border-b-0`}
          >
            <Radio checked={c.boxer.id === selectedId} />
            <span>
              <strong>{c.boxer.firstName}</strong> {c.boxer.lastName}
              <br />
              <span className="text-[12px] text-ink-muted">
                {sexLabel(c.boxer.sex)} · {shortClubName(c.boxer.clubName)}
              </span>
            </span>
            <span className="font-semibold">{formatKg(c.boxer.weightKg)}</span>
            <span className="font-semibold">{c.boxer.fights}</span>
            <span className="flex flex-col items-start gap-1">
              <Verdict level={c.compatibility.level} />
              {c.compatibility.experienceAlert && <ExperienceAlert />}
              <span className="text-[12px] text-ink-muted">{formatGap(c.compatibility)}</span>
            </span>
            <span>{statusPill(c)}</span>
          </button>
        ))}
      </div>

      <div className="flex flex-col gap-3.5 min-[900px]:hidden">
        {candidates.map((c) => (
          <button key={c.boxer.id} {...props(c)} className={`${rowClass} flex items-center gap-3 rounded-lg bg-surface-raised px-3.5 py-3 shadow-soft`}>
            <Radio checked={c.boxer.id === selectedId} />
            <span className="min-w-0 flex-1">
              <span className="block font-display text-[16px] leading-5 font-extrabold">{fullName(c.boxer)}</span>
              <span className="block text-[12px] text-ink-muted">
                {sexLabel(c.boxer.sex)} · {shortClubName(c.boxer.clubName)} · {formatKg(c.boxer.weightKg)} · {formatFights(c.boxer.fights)}
              </span>
              <span className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-1">
                <Verdict level={c.compatibility.level} />
                {c.compatibility.experienceAlert && <ExperienceAlert />}
                <span className="text-[11px] text-ink-muted">{formatGap(c.compatibility)}</span>
              </span>
              <span className="mt-1 block">{statusPill(c)}</span>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

export default CandidateList;
