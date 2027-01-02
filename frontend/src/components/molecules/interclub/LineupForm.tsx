import { useState } from "react";
import { Link } from "react-router-dom";
import { useAsync } from "../../../hooks/useAsync";
import { ApiError } from "../../../lib/api";
import { SEXES, formatWeight } from "../../../lib/fighters";
import type { Practice } from "../../../lib/attendance";
import { detailsOf, entryId, getRoster, isComplete, toPicks } from "../../../lib/lineup";
import type { Details, Pick, RosterEntry } from "../../../lib/lineup";
import Button from "../../atoms/Buttons";
import PracticeFilter, { PracticePill } from "../attendance/PracticeFilter";
import BirthDateField from "../form/BirthDateField";
import TextField from "../form/TextField";
import StateMessage from "../StateMessage";
import ChoiceGroup from "./ChoiceGroup";
import { plural, t } from "../../../i18n";

const yearsAgo = (years: number) => {
  const d = new Date();
  d.setFullYear(d.getFullYear() - years);
  return d.toISOString().slice(0, 10);
};

interface LineupFormProps {
  /** Ids (combattants et adhérents) cochés à l'ouverture. */
  initial: string[];
  submitLabel: string;
  onSubmit: (boxers: Pick[]) => Promise<void>;
}

function Row({ entry, checked, onToggle, details, onDetails, missing }: {
  entry: RosterEntry;
  checked: boolean;
  onToggle: () => void;
  details: Details;
  onDetails: (d: Details) => void;
  missing: boolean;
}) {
  const name = `${entry.firstName} ${entry.lastName}`;
  // Les infos d'un loisir ne sont demandées que tant qu'elles n'ont jamais été enregistrées.
  const ask = checked && entry.memberId !== null && !(entry.sex && entry.birthDate && entry.weightKg);
  return (
    <li className="flex flex-col gap-2.5 border-b border-line py-1.5 last:border-b-0">
      <label className="flex min-h-11 cursor-pointer items-center gap-3">
        <input type="checkbox" className="size-5 flex-none accent-ink" checked={checked} onChange={onToggle} />
        <span className="min-w-0 flex-1 text-[15px] font-semibold">
          {name}
          {entry.weightKg !== null && <span className="font-medium text-ink-muted"> · {formatWeight(entry.weightKg)}</span>}
        </span>
        <PracticePill competitor={entry.fighterId !== null} />
      </label>
      {ask && (
        <div className="flex flex-col gap-3 pb-2 pl-8">
          <ChoiceGroup label={t("Sexe")} options={SEXES} value={details.sex} onChange={(sex) => onDetails({ ...details, sex })} />
          <BirthDateField label={t("Date de naissance")} value={details.birthDate} min={yearsAgo(60)} max={yearsAgo(4)} onChange={(birthDate) => onDetails({ ...details, birthDate })} />
          <TextField label={t("Poids (kg)")} inputMode="decimal" value={details.weight} onChange={(e) => onDetails({ ...details, weight: e.target.value })} />
          {missing && (
            <p role="alert" className="m-0 text-[14px] leading-5 font-bold text-red-deep">
              {t("Renseigne le sexe, la date de naissance et le poids de {name}.", { name })}
            </p>
          )}
        </div>
      )}
    </li>
  );
}

function Picker({ roster, initial, submitLabel, onSubmit }: LineupFormProps & { roster: RosterEntry[] }) {
  const [checked, setChecked] = useState(() => new Set(initial.filter((id) => roster.some((e) => entryId(e) === id))));
  const [details, setDetails] = useState<Record<string, Details>>({});
  const [practice, setPractice] = useState<Practice>("all");
  const [incomplete, setIncomplete] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  const shown = roster.filter((e) => practice === "all" || (e.fighterId !== null) === (practice === "competitors"));
  const allShown = shown.length > 0 && shown.every((e) => checked.has(entryId(e)));
  const toggle = (ids: string[], on: boolean) =>
    setChecked((current) => {
      const next = new Set(current);
      for (const id of ids) {
        if (on) next.add(id);
        else next.delete(id);
      }
      return next;
    });

  const submit = async () => {
    setError(undefined);
    if (checked.size === 0) return setError(t("Choisis au moins un boxeur."));
    const result = toPicks(roster, checked, details);
    if ("incomplete" in result) {
      setIncomplete(result.incomplete);
      setPractice("all");
      return setError(t("Complète les infos des loisirs cochés."));
    }
    setIncomplete([]);
    setBusy(true);
    try {
      await onSubmit(result.boxers);
    } catch (err) {
      setError(
        err instanceof ApiError && err.code === "closed"
          ? t("La sélection n'est plus modifiable.")
          : t("Ta sélection n'a pas pu être enregistrée. Réessaie dans un instant."),
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <PracticeFilter competitors={roster.map((e) => e.fighterId !== null)} value={practice} onChange={setPractice} />
      {shown.length > 0 && (
        <Button size="sm" variant="ghost" className="self-start px-0" onClick={() => toggle(shown.map(entryId), !allShown)}>
          {allShown ? t("Tout décocher") : t("Tout cocher")}
        </Button>
      )}
      <ul className="m-0 flex list-none flex-col p-0">
        {shown.map((e) => {
          const id = entryId(e);
          return (
            <Row
              key={id}
              entry={e}
              checked={checked.has(id)}
              onToggle={() => toggle([id], !checked.has(id))}
              details={details[id] ?? detailsOf(e)}
              onDetails={(d) => {
                setError(undefined);
                setDetails((all) => ({ ...all, [id]: d }));
              }}
              missing={incomplete.includes(id) && !isComplete(details[id] ?? detailsOf(e))}
            />
          );
        })}
      </ul>
      {error && (
        <p role="alert" className="m-0 text-[14px] leading-5 font-bold text-red-deep">
          {error}
        </p>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-[14px] font-semibold text-ink-muted">{plural(checked.size, "{n} boxeur choisi", "{n} boxeurs choisis")}</span>
        <Button size="sm" disabled={busy} onClick={() => void submit()}>
          {submitLabel}
        </Button>
      </div>
    </div>
  );
}

/** Choix des boxeurs (compétiteurs et loisirs) que mon club envoie à un interclub. */
function LineupForm(props: LineupFormProps) {
  const roster = useAsync(getRoster, "roster");
  if (roster.status === "loading") return <StateMessage>{t("Chargement…")}</StateMessage>;
  if (roster.status === "error") return <StateMessage alert>{t("Impossible de charger tes adhérents. Recharge la page.")}</StateMessage>;
  if (roster.data.length === 0) {
    return (
      <p className="m-0 text-[15px] leading-5.5 text-ink-muted">
        {t("Ton club n'a encore ni combattant ni adhérent.")}{" "}
        <Link to="/profil/combattants/nouveau" className="font-bold text-red-deep underline">
          {t("Ajouter un combattant")}
        </Link>
        {" · "}
        <Link to="/presences/adherents" className="font-bold text-red-deep underline">
          {t("Ajouter un adhérent")}
        </Link>
      </p>
    );
  }
  return <Picker {...props} roster={roster.data} />;
}

export default LineupForm;
