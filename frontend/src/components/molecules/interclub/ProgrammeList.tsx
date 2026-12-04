import Pill from "../../atoms/Pill";
import ExperienceAlert from "./ExperienceAlert";
import { categoryLabel, categoryTone, formatFights, formatGap, formatKg, fullName, shortClubName } from "../../../lib/interclub";
import type { Boxer, Sparring } from "../../../lib/interclub";

function Side({ boxer, right }: { boxer: Boxer; right?: boolean }) {
  return (
    <div className={`min-w-0 flex-1 text-[12px] leading-4.25 text-ink-muted min-[900px]:text-[13px] min-[900px]:leading-normal ${right ? "text-right" : ""}`}>
      <strong className="text-[15px] text-ink min-[900px]:font-display min-[900px]:text-[19px] min-[900px]:font-extrabold">{fullName(boxer)}</strong>
      <br />
      {shortClubName(boxer.clubName)} · {formatKg(boxer.weightKg)} · {formatFights(boxer.fights)}
    </div>
  );
}

/** Programme : les sparrings validés, numérotés. Les écarts hors seuils, les sexes à vérifier, les écarts d'expérience et les choix de l'entraîneur sont signalés. */
function ProgrammeList({ sparrings }: { sparrings: Sparring[] }) {
  return (
    <ol className="m-0 flex list-none flex-col gap-3.5 p-0 min-[900px]:gap-3">
      {sparrings.map((s) => (
        <li key={s.id} className="flex flex-col gap-2 rounded-lg bg-surface-raised px-3.5 py-3 shadow-soft min-[900px]:px-5.5 min-[900px]:py-4.5">
          <div className="flex items-center gap-3 min-[900px]:gap-4.5">
            <div
              aria-label={`Sparring ${s.number}`}
              className="grid h-8.5 w-8.5 flex-none place-items-center rounded-full bg-ink font-display text-[15px] font-black text-canvas min-[900px]:h-11 min-[900px]:w-11 min-[900px]:text-[18px]"
            >
              {s.number}
            </div>
            <Side boxer={s.boxerA} />
            <span className="flex-none text-[11px] font-extrabold tracking-[.08em] min-[900px]:rounded-pill min-[900px]:bg-ink min-[900px]:px-3.5 min-[900px]:py-1.5 min-[900px]:text-[12px] min-[900px]:tracking-[0.08em] min-[900px]:text-canvas">
              VS
            </span>
            <Side boxer={s.boxerB} right />
            <div className="hidden w-30 flex-none text-right min-[900px]:block">
              <Pill tone={categoryTone(s.boxerA.ageCategory)}>{categoryLabel(s.boxerA.ageCategory)}</Pill>
            </div>
          </div>
          {(s.compatibility.level === "out" || s.compatibility.level === "sex" || s.compatibility.experienceAlert || s.coachChoice) && (
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 pl-11.5 min-[900px]:pl-15.5">
              {s.compatibility.level === "out" && (
                <>
                  <Pill tone="red">⚠ Hors seuils</Pill>
                  <span className="text-[12px] text-ink-muted">{formatGap(s.compatibility)}</span>
                </>
              )}
              {s.compatibility.level === "sex" && (
                <>
                  <Pill tone="red">⚠ Sexes différents ou à renseigner</Pill>
                  <span className="text-[12px] text-ink-muted">{formatGap(s.compatibility)}</span>
                </>
              )}
              {s.compatibility.experienceAlert && <ExperienceAlert />}
              {s.coachChoice && <Pill tone="neutral">Choix de l'entraîneur</Pill>}
            </div>
          )}
        </li>
      ))}
    </ol>
  );
}

export default ProgrammeList;
