import { useCallback, useEffect, useRef, useState } from "react";
import Pill from "../../atoms/Pill";
import RadialMenu from "../RadialMenu";
import ExperienceAlert from "./ExperienceAlert";
import Verdict from "./Verdict";
import {
  formatFights,
  formatGap,
  formatKg,
  fullName,
  shortClubName,
} from "../../../lib/interclub";
import type { Boxer, Sparring } from "../../../lib/interclub";
import { t } from "../../../i18n";

const columns = "grid-cols-[24px_1.3fr_70px_70px_1.3fr_70px_70px_160px_150px]";
const headers = [
  "",
  t("Boxeur 1"),
  t("Poids"),
  t("Combats"),
  t("Boxeur 2"),
  t("Poids"),
  t("Combats"),
  t("Compatibilité"),
  "",
];

interface ProposalListProps {
  interclubId: string;
  sparrings: Sparring[];
  /** Id du sparring dont la validation est en cours d'enregistrement. */
  busyId: string | null;
  onToggle: (sparring: Sparring) => void;
  /** Sparrings cochés pour être validés ensemble. */
  selected: Set<string>;
  onSelect: (id: string, checked: boolean) => void;
  /** Validation groupée en cours : plus rien n'est modifiable. */
  saving: boolean;
}

/** Case à cocher d'un sparring à valider ; place vide s'il l'est déjà. */
function SelectBox({ sparring, selected, onSelect, disabled }: { sparring: Sparring; selected: boolean; onSelect: (id: string, checked: boolean) => void; disabled: boolean }) {
  if (sparring.validated) return <span className="w-6 flex-none" />;
  return (
    <label className="-m-2.5 flex flex-none cursor-pointer p-2.5">
      <input
        type="checkbox"
        className="size-5 cursor-pointer accent-ink focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-ink"
        aria-label={t("Sélectionner le sparring {pair}", { pair: pairName(sparring) })}
        checked={selected}
        disabled={disabled}
        onChange={(e) => onSelect(sparring.id, e.target.checked)}
      />
    </label>
  );
}

const pairName = (s: Sparring) => t("{first} contre {second}", { first: fullName(s.boxerA), second: fullName(s.boxerB) });

/** Actions d'un sparring (valider ou annuler la validation, modifier) dans un menu en demi-cercle ; le statut reste visible à côté. */
function SparringActions({
  sparring,
  busy,
  onToggle,
  modifyTo,
}: {
  sparring: Sparring;
  busy: boolean;
  onToggle: () => void;
  modifyTo: string;
}) {
  const pair = pairName(sparring);
  return (
    <span className="flex items-center justify-end gap-2">
      {sparring.validated && <Pill tone="success">{t("✓ Validé")}</Pill>}
      <RadialMenu
        label={t("Actions pour le sparring {pair}", { pair })}
        items={[
          {
            label: sparring.validated ? t("Annuler la validation") : t("Valider"),
            ariaLabel: sparring.validated ? t("Annuler la validation du sparring {pair}", { pair }) : t("Valider le sparring {pair}", { pair }),
            onSelect: onToggle,
            disabled: busy,
          },
          {
            label: t("Modifier"),
            to: modifyTo,
            ariaLabel: t("Modifier l'adversaire du sparring {pair}", { pair }),
          },
        ]}
      />
    </span>
  );
}

function Fighter({ boxer, right }: { boxer: Boxer; right?: boolean }) {
  return (
    <div className={`min-w-0 flex-1 ${right ? "text-right" : ""}`}>
      <div className="font-display text-[15px] leading-4.75 font-extrabold">
        {fullName(boxer)}
      </div>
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
      {shortClubName(b.clubName)}
    </span>
  </span>
);

/** Propositions de sparring : paires face à face (cartes sur mobile, tableau sur desktop). */
function ProposalList({
  interclubId,
  sparrings,
  busyId,
  onToggle,
  selected,
  onSelect,
  saving,
}: ProposalListProps) {
  const modifyTo = (s: Sparring) =>
    `/interclubs/${interclubId}/propositions/${s.id}/modifier`;
  const scroller = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState(false);
  // Indique qu'il reste des lignes sous la zone visible.
  const check = useCallback(() => {
    const el = scroller.current;
    if (el) setMore(el.scrollHeight - el.scrollTop - el.clientHeight > 4);
  }, []);
  useEffect(() => {
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, [check, sparrings]);
  return (
    <>
      <div className="relative hidden min-[900px]:block">
        <div
          ref={scroller}
          onScroll={check}
          className="max-h-[60vh] overflow-y-auto rounded-lg bg-surface-raised shadow-soft"
        >
          <div
            className={`grid ${columns} sticky top-0 z-10 items-center gap-3 bg-surface-sunken px-6 py-3 text-[12px] font-bold tracking-[0.08em] text-ink-muted uppercase`}
          >
            {headers.map((h, i) => (
              <span key={i}>{h}</span>
            ))}
          </div>
          {sparrings.map((s) => (
            <div
              key={s.id}
              className={`grid ${columns} min-h-17.5 items-center gap-3 border-b border-line px-6 py-2 text-[15px] last:border-b-0`}
            >
              <SelectBox sparring={s} selected={selected.has(s.id)} onSelect={onSelect} disabled={saving} />
              {cell(s.boxerA)}
              <span className="font-semibold">
                {formatKg(s.boxerA.weightKg)}
              </span>
              <span className="font-semibold">{s.boxerA.fights}</span>
              {cell(s.boxerB)}
              <span className="font-semibold">
                {formatKg(s.boxerB.weightKg)}
              </span>
              <span className="font-semibold">{s.boxerB.fights}</span>
              <span className="flex flex-col items-start gap-1">
                <Verdict level={s.compatibility.level} />
                {s.compatibility.experienceAlert && <ExperienceAlert />}
                <span className="text-[12px] text-ink-muted">
                  {formatGap(s.compatibility)}
                </span>
              </span>
              <SparringActions
                sparring={s}
                busy={saving || busyId === s.id}
                onToggle={() => onToggle(s)}
                modifyTo={modifyTo(s)}
              />
            </div>
          ))}
        </div>
        {more && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 flex h-14 items-end justify-center rounded-b-lg bg-gradient-to-t from-surface-raised via-surface-raised/80 to-transparent pb-1.5 text-[12px] font-bold tracking-[0.08em] text-ink-muted uppercase"
          >
            {t("Faire défiler ↓")}
          </div>
        )}
      </div>

      <ul className="m-0 flex list-none flex-col gap-3.5 p-0 min-[900px]:hidden">
        {sparrings.map((s) => (
          <li
            key={s.id}
            className="flex gap-3 rounded-lg bg-surface-raised px-3.5 py-3 shadow-soft"
          >
            <div className="flex items-center">
              <SelectBox sparring={s} selected={selected.has(s.id)} onSelect={onSelect} disabled={saving} />
            </div>
            <div className="flex min-w-0 flex-1 flex-col gap-2">
            <div className="flex items-center gap-2">
              <Fighter boxer={s.boxerA} />
              <span className="flex-none rounded-pill bg-ink px-2.25 py-1 text-[11px] font-extrabold text-canvas">
                VS
              </span>
              <Fighter boxer={s.boxerB} right />
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="flex flex-wrap items-center gap-1.5">
                <Verdict level={s.compatibility.level} />
                {s.compatibility.experienceAlert && <ExperienceAlert />}
              </span>
              <SparringActions
                sparring={s}
                busy={saving || busyId === s.id}
                onToggle={() => onToggle(s)}
                modifyTo={modifyTo(s)}
              />
            </div>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}

export default ProposalList;
