import { useNavigate } from "react-router-dom";
import Button from "../../components/atoms/Buttons";
import ChoiceGroup from "../../components/molecules/interclub/ChoiceGroup";
import ChipGroup from "../../components/molecules/form/ChipGroup";
import WeightRangeFields from "../../components/molecules/form/WeightRangeFields";
import SelectField from "../../components/molecules/form/SelectField";
import TextField from "../../components/molecules/form/TextField";
import EmptyState from "../../components/molecules/EmptyState";
import PageHeader from "../../components/molecules/PageHeader";
import StateMessage from "../../components/molecules/StateMessage";
import { useAsync } from "../../hooks/useAsync";
import {
  DISCIPLINES,
  criteriaForFighter,
  fighterName,
  formatWeights,
  monthLabel,
  practicedDisciplines,
  searchOpponents,
  searchQuery,
  searchRange,
  upcomingMonths,
} from "../../lib/fighters";
import type { Discipline, Fighter, SearchCriteria } from "../../lib/fighters";
import ClubShell from "./ClubShell";
import { useSearch } from "./useSearch";
import { plural, t } from "../../i18n";

const months = upcomingMonths();
const FIELD = "min-[900px]:gap-2";

function Criteria() {
  const { load, fighters, criteria, setCriteria } = useSearch();
  const navigate = useNavigate();
  const search = useAsync(
    () => (criteria && searchRange(criteria) ? searchOpponents(criteria) : Promise.resolve(null)),
    criteria ? searchQuery(criteria) : "none",
    250,
  );

  if (load.status !== "ready" || !criteria) {
    return (
      <ClubShell>
        <PageHeader title={t("Trouver un adversaire")} />
        {load.status === "ready" ? (
          <EmptyState title={t("Ton ring est vide")}>
            {t("Ton club n'a pas encore de combattant. Ajoutes-en un pour chercher un adversaire.")}
          </EmptyState>
        ) : (
          <StateMessage alert={load.status === "error"}>
            {load.status === "loading"
              ? t("Chargement de tes combattants…")
              : t("Impossible de charger tes combattants. Recharge la page.")}
          </StateMessage>
        )}
      </ClubShell>
    );
  }

  const update = (patch: Partial<SearchCriteria>) => setCriteria({ ...criteria, ...patch });
  const validRange = searchRange(criteria) !== null;
  const count = validRange && search.status === "done" && search.data ? search.data.total : undefined;
  const disabledReason = !validRange
    ? t("Indique le poids recherché et l'écart toléré.")
    : count === 0
      ? t("Aucun combattant ne correspond : élargis tes critères.")
      : undefined;
  const canSearch = count !== undefined && count > 0;
  const submit = () => navigate("/adversaires/resultats");

  return (
    <ClubShell
      mobileActionsClassName="pb-3"
      mobileActions={
        <div className="flex flex-col gap-1.5">
          <Button size="lg" disabled={!canSearch} onClick={submit}>
            {count === undefined ? t("Voir les combattants") : plural(count, "Voir {n} combattant", "Voir {n} combattants")}
          </Button>
          {disabledReason && <p className="m-0 text-center text-[12px] leading-4 text-ink-muted">{disabledReason}</p>}
        </div>
      }
    >
      <PageHeader
        title={t("Trouver un adversaire")}
        subtitle={
          <>
            {criteria.sparring ? t("Décris le sparring que tu cherches.") : t("Décris le combat que tu cherches.")}
            <span className="hidden min-[900px]:inline"> {t("On te montre les combattants des autres clubs qui correspondent.")}</span>
          </>
        }
      />
      <div className="flex flex-col gap-3.5 min-[900px]:flex-row min-[900px]:items-start min-[900px]:gap-7">
        <form
          onSubmit={(e) => e.preventDefault()}
          className={
            "flex flex-col gap-3.5 min-[900px]:box-border min-[900px]:min-w-0 min-[900px]:flex-1 min-[900px]:grid min-[900px]:grid-cols-2 " +
            "min-[900px]:gap-x-4 min-[900px]:gap-y-5 min-[900px]:rounded-[28px] min-[900px]:border-2 min-[900px]:border-ink " +
            "min-[900px]:bg-surface-raised min-[900px]:p-7 min-[900px]:shadow-[6px_6px_0_0_var(--color-ink)]"
          }
        >
          <div className="min-[900px]:col-span-2">
            <ChoiceGroup
              label={t("Je cherche")}
              options={[
                { value: "fight", label: t("Un combat") },
                { value: "sparring", label: t("Un sparring") },
              ]}
              value={criteria.sparring ? "sparring" : "fight"}
              onChange={(value) => update({ sparring: value === "sparring" })}
            />
          </div>
          <SelectField
            label={t("Ton combattant")}
            className={`${FIELD} min-[900px]:col-span-2`}
            value={criteria.fighterId}
            onChange={(e) => {
              const fighter = fighters.find((f) => f.id === e.target.value);
              if (fighter) setCriteria(criteriaForFighter(fighter, criteria.month, criteria.sparring));
            }}
          >
            {fighters.map((f) => (
              <option key={f.id} value={f.id}>
                {`${fighterName(f)} · ${formatWeights(f.weightClassesKg)} · ${plural(f.fights, "{n} combat", "{n} combats")}`}
              </option>
            ))}
          </SelectField>

          <DisciplineChips
            fighter={fighters.find((f) => f.id === criteria.fighterId)}
            value={criteria.disciplines}
            onChange={(disciplines) => update({ disciplines })}
            className="min-[900px]:col-span-2"
          />

          <WeightRangeFields
            className="min-[900px]:col-span-2"
            weight={criteria.weight}
            tolerance={criteria.tolerance}
            onChange={update}
          />

          <SelectField
            label={t("Date souhaitée")}
            className={`${FIELD} min-[900px]:col-span-2`}
            value={criteria.month}
            onChange={(e) => update({ month: e.target.value })}
          >
            <option value="">{t("Peu importe")}</option>
            {months.map((m) => (
              <option key={m} value={m}>
                {monthLabel(m)}
              </option>
            ))}
          </SelectField>

          <div className="grid grid-cols-2 gap-x-2.5 gap-y-3.5 min-[900px]:col-span-2 min-[900px]:grid-cols-subgrid min-[900px]:gap-x-4 min-[900px]:gap-y-5">
            <TextField className={`${FIELD} col-span-2`} label={t("Combats maximum")} inputMode="numeric" value={criteria.maxFights} placeholder={t("Sans limite")} onChange={(e) => update({ maxFights: e.target.value })} />
            <TextField className={FIELD} label={t("Victoires minimum")} inputMode="numeric" value={criteria.minWins} onChange={(e) => update({ minWins: e.target.value })} />
            <TextField className={FIELD} label={t("Défaites maximum")} inputMode="numeric" value={criteria.maxLosses} placeholder={t("Peu importe")} onChange={(e) => update({ maxLosses: e.target.value })} />
          </div>
        </form>

        <aside className="hidden w-75 flex-none flex-col gap-4 min-[900px]:flex">
          <div className="flex items-center gap-3.5 rounded-2xl border-t-4 border-corner-blue bg-blue-tint p-4">
            <span className="font-display text-[40px] leading-10 font-black text-corner-blue">{count ?? "–"}</span>
            <span className="text-[14px] leading-5 font-semibold">
              {t(count === 1 ? "combattant compatible avec ces critères." : "combattants compatibles avec ces critères.")}
            </span>
          </div>
          <div className="mt-2 flex flex-col gap-2.5">
            <Button size="lg" className="min-h-14 px-8" disabled={!canSearch} onClick={submit}>
              {t("Rechercher")}
            </Button>
            {disabledReason && <p className="m-0 text-[13px] leading-4.5 font-bold text-red-deep">{disabledReason}</p>}
          </div>
          <p className="m-0 text-[13px] leading-4.5 text-ink-muted">
            {t("Les adversaires sont proposés autour du poids recherché, dans l'écart toléré.")}
          </p>
        </aside>
      </div>
    </ClubShell>
  );
}

/** Disciplines recherchées : uniquement celles que ton combattant pratique, au moins une. */
function DisciplineChips({
  fighter,
  value,
  onChange,
  className,
}: {
  fighter: Fighter | undefined;
  value: Discipline[];
  onChange: (d: Discipline[]) => void;
  className?: string;
}) {
  const options = DISCIPLINES.filter((d) => fighter && practicedDisciplines(fighter).includes(d.value));
  return (
    <ChipGroup
      className={className}
      labelGap="gap-1.5 min-[900px]:gap-2"
      label={t("Disciplines")}
      hint={options.length > 1 ? t("(plusieurs choix, parmi celles de ton combattant)") : undefined}
      options={options.map((d) => d.label)}
      value={options.filter((d) => value.includes(d.value)).map((d) => d.label)}
      onChange={(labels) => {
        const picked = options.filter((d) => labels.includes(d.label)).map((d) => d.value);
        if (picked.length > 0) onChange(picked);
      }}
    />
  );
}

export default Criteria;
