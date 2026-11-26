import { Link } from "react-router-dom";
import Button from "../../atoms/Buttons";
import Verdict from "./Verdict";
import { categoryLabel, formatFights, formatGap, formatKg, fullName, shortClubName } from "../../../lib/interclub";
import type { Boxer, Sparring } from "../../../lib/interclub";

const columns = "grid-cols-[1.3fr_70px_70px_1.3fr_70px_70px_160px_110px]";
const headers = ["Boxeur 1", "Poids", "Combats", "Boxeur 2", "Poids", "Combats", "Compatibilité", ""];

interface ProposalListProps {
  interclubId: string;
  sparrings: Sparring[];
  /** Id du sparring dont la validation est en cours d'enregistrement. */
  busyId: string | null;
  onToggle: (sparring: Sparring) => void;
}

const modifyLink = "font-bold text-red-deep underline hover:text-ink focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-ink";

function ValidateButton({ sparring, busy, onToggle, className = "" }: { sparring: Sparring; busy: boolean; onToggle: () => void; className?: string }) {
  return (
    <Button
      variant={sparring.validated ? "confirm" : "secondary"}
      size="sm"
      flat
      disabled={busy}
      aria-pressed={sparring.validated}
      aria-label={`${sparring.validated ? "Annuler la validation du" : "Valider le"} sparring ${fullName(sparring.boxerA)} contre ${fullName(sparring.boxerB)}`}
      onClick={onToggle}
      className={className}
    >
      {sparring.validated ? "✓ Validé" : "Valider"}
    </Button>
  );
}

function Fighter({ boxer, right }: { boxer: Boxer; right?: boolean }) {
  return (
    <div className={`min-w-0 flex-1 ${right ? "text-right" : ""}`}>
      <div className="font-display text-[15px] leading-4.75 font-extrabold">{fullName(boxer)}</div>
      <div className="text-[12px] text-ink-muted">
        {shortClubName(boxer.clubName)}
        <br />
        {formatKg(boxer.weightKg)} · {formatFights(boxer.fights)}
      </div>
    </div>
  );
}

const cell = (b: Boxer) => (
  <span>
    <strong>{b.firstName}</strong> {b.lastName}
    <br />
    <span className="text-[12px] text-ink-muted">
      {categoryLabel(b.ageCategory)} · {shortClubName(b.clubName)}
    </span>
  </span>
);

/** Propositions de sparring : paires face à face (cartes sur mobile, tableau sur desktop). */
function ProposalList({ interclubId, sparrings, busyId, onToggle }: ProposalListProps) {
  const modifyTo = (s: Sparring) => `/interclubs/${interclubId}/propositions/${s.id}/modifier`;
  return (
    <>
      <div className="hidden overflow-hidden rounded-lg bg-surface-raised shadow-soft min-[900px]:block">
        <div
          className={`grid ${columns} items-center gap-3 bg-surface-sunken px-6 py-3 text-[12px] font-bold tracking-[0.08em] text-ink-muted uppercase`}
        >
          {headers.map((h, i) => (
            <span key={i}>{h}</span>
          ))}
        </div>
        {sparrings.map((s) => (
          <div key={s.id} className={`grid ${columns} min-h-17.5 items-center gap-3 border-b border-line px-6 text-[15px] last:border-b-0`}>
            {cell(s.boxerA)}
            <span className="font-semibold">{formatKg(s.boxerA.weightKg)}</span>
            <span className="font-semibold">{s.boxerA.fights}</span>
            {cell(s.boxerB)}
            <span className="font-semibold">{formatKg(s.boxerB.weightKg)}</span>
            <span className="font-semibold">{s.boxerB.fights}</span>
            <span className="flex flex-col items-start gap-1">
              <Verdict level={s.compatibility.level} />
              <span className="text-[12px] text-ink-muted">{formatGap(s.compatibility)}</span>
            </span>
            <span className="flex flex-col items-center gap-1">
              <ValidateButton sparring={s} busy={busyId === s.id} onToggle={() => onToggle(s)} className="px-3.5" />
              <Link to={modifyTo(s)} className={`text-[13px] ${modifyLink}`}>
                Modifier
              </Link>
            </span>
          </div>
        ))}
      </div>

      <ul className="m-0 flex list-none flex-col gap-3.5 p-0 min-[900px]:hidden">
        {sparrings.map((s) => (
          <li key={s.id} className="flex flex-col gap-2 rounded-lg bg-surface-raised px-3.5 py-3 shadow-soft">
            <div className="flex items-center gap-2">
              <Fighter boxer={s.boxerA} />
              <span className="flex-none rounded-pill bg-ink px-2.25 py-1 text-[11px] font-extrabold text-canvas">VS</span>
              <Fighter boxer={s.boxerB} right />
            </div>
            <div>
              <Verdict level={s.compatibility.level} />
            </div>
            <div className="flex items-center justify-between gap-2">
              <Link to={modifyTo(s)} className={`inline-flex min-h-11 items-center text-[14px] ${modifyLink}`}>
                Modifier
              </Link>
              <ValidateButton sparring={s} busy={busyId === s.id} onToggle={() => onToggle(s)} className="flex-none" />
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}

export default ProposalList;
