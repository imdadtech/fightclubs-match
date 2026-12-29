import { Link, Navigate } from "react-router-dom";
import Chip from "../../components/atoms/Chip";
import OpponentCard from "../../components/molecules/OpponentCard";
import PageHeader from "../../components/molecules/PageHeader";
import StateMessage from "../../components/molecules/StateMessage";
import { useAsync } from "../../hooks/useAsync";
import {
  DISCIPLINES,
  fighterName,
  formatWeight,
  formatWeights,
  monthLabel,
  monthName,
  practicedDisciplines,
  searchOpponents,
  searchQuery,
  upcomingMonths,
} from "../../lib/fighters";
import ClubShell from "./ClubShell";
import { useSearch } from "./useSearch";
import { plural, t } from "../../i18n";

const label = "text-[12px] font-bold tracking-[0.08em] text-ink-muted uppercase";

function Results() {
  const { criteria, setCriteria, fighters } = useSearch();
  const search = useAsync(
    () => (criteria ? searchOpponents(criteria) : Promise.reject(new Error("no criteria"))),
    criteria ? searchQuery(criteria) : "none",
  );
  if (!criteria) return <Navigate to="/adversaires" replace />;

  const own = search.status === "done" ? search.data.fighter : undefined;
  // Disponibilité : le mois souhaité et le suivant ; aucun actif = tous les mois.
  const base = criteria.month || upcomingMonths(1)[0];
  const availability = [base, upcomingMonths(13).find((m) => m > base) ?? base];
  const weightOptions = [...new Set([...(own?.weightClassesKg ?? []), ...criteria.weights])].sort((a, b) => a - b);
  const total = search.status === "done" ? search.data.total : undefined;

  // Seulement les disciplines de ton combattant ; au moins une reste sélectionnée.
  const searcher = fighters.find((f) => f.id === criteria.fighterId);
  const disciplineChips = DISCIPLINES.filter((d) => searcher && practicedDisciplines(searcher).includes(d.value)).map((d) => (
    <Chip
      key={d.value}
      active={criteria.disciplines.includes(d.value)}
      onClick={() => {
        const selected = criteria.disciplines.includes(d.value);
        const disciplines = selected ? criteria.disciplines.filter((x) => x !== d.value) : [...criteria.disciplines, d.value];
        if (disciplines.length > 0) setCriteria({ ...criteria, disciplines });
      }}
    >
      {d.label}
    </Chip>
  ));
  const weightChips = weightOptions.map((w) => (
    <Chip
      key={w}
      active={criteria.weights.includes(w)}
      onClick={() => {
        const weights = criteria.weights.includes(w) ? criteria.weights.filter((x) => x !== w) : [...criteria.weights, w];
        if (weights.length > 0) setCriteria({ ...criteria, weights });
      }}
    >
      {formatWeight(w)}
    </Chip>
  ));
  const monthChips = availability.map((m) => (
    <Chip key={m} active={criteria.month === m} onClick={() => setCriteria({ ...criteria, month: criteria.month === m ? "" : m })}>
      {monthName(m).replace(/^./, (c) => c.toUpperCase())}
    </Chip>
  ));

  const ownSummary = own && (
    <>
      <strong>{fighterName(own)}</strong> · {formatWeights(own.weightClassesKg)} · {plural(own.age, "{n} an", "{n} ans")} · {plural(own.fights, "{n} combat", "{n} combats")}
    </>
  );

  return (
    <ClubShell>
      <PageHeader title={t("Trouver un adversaire")} subtitle={t("Les combattants des autres clubs qui peuvent boxer contre le tien.")} subtitleDesktopOnly />

      <div className="flex flex-col gap-3.5 min-[900px]:flex-row min-[900px]:items-start min-[900px]:gap-7">
        {/* Mobile : bloc « Pour ton combattant » puis filtres en défilement horizontal */}
        <div className="flex flex-col gap-3.5 min-[900px]:box-border min-[900px]:w-62.5 min-[900px]:flex-none min-[900px]:gap-5 min-[900px]:rounded-lg min-[900px]:bg-surface-raised min-[900px]:p-5 min-[900px]:shadow-soft">
          <div className="flex items-center gap-2.5 rounded-md border-t-4 border-corner-red bg-red-tint px-3 py-2.5 min-[900px]:flex-col min-[900px]:items-stretch min-[900px]:gap-1.5 min-[900px]:px-3.5 min-[900px]:py-3">
            <div className="min-w-0 text-[14px] leading-5">
              <span className="text-[12px] font-bold tracking-[0.08em] text-red-deep uppercase min-[900px]:block">{t("Pour ton combattant")}</span>
              <br className="min-[900px]:hidden" />
              {ownSummary}
            </div>
            <Link
              to="/adversaires"
              className="ml-auto inline-flex min-h-11 flex-none items-center text-[14px] font-bold text-red-deep underline min-[900px]:hidden"
            >
              {t("Modifier la recherche")}
            </Link>
          </div>

          <div className="flex flex-col gap-2 min-[900px]:gap-5">
            <FilterRow title={t("Disciplines")}>{disciplineChips}</FilterRow>
            <FilterRow title={t("Catégorie de poids")} mobileTitle={t("Catégorie de poids et disponibilité")} extraMobile={monthChips}>
              {weightChips}
            </FilterRow>
            <FilterRow title={t("Disponibilité")} desktopOnly>{monthChips}</FilterRow>
          </div>
          <Link
            to="/adversaires"
            className="hidden min-h-11 items-center text-[15px] font-bold text-red-deep no-underline min-[900px]:inline-flex"
          >
            {t("Modifier la recherche")}
          </Link>
        </div>

        <div className="flex min-w-0 flex-col gap-3 min-[900px]:flex-1 min-[900px]:gap-3.5">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-[15px] font-bold min-[900px]:text-[17px]">
              {total === undefined ? t("Recherche en cours…") : plural(total, "{n} combattant compatible", "{n} combattants compatibles")}
            </span>
            <span className="text-[12px] font-medium text-ink-muted min-[900px]:text-[13px]">{t("Triés par compatibilité")}</span>
          </div>
          {search.status === "error" && <StateMessage alert>{t("Impossible de charger les résultats. Réessaie dans un instant.")}</StateMessage>}
          {search.status === "done" && search.data.total === 0 && (
            <StateMessage>
              {criteria.month
                ? t("Aucun combattant ne correspond pour {month}. Modifie la recherche pour élargir tes critères.", { month: monthLabel(criteria.month) })
                : t("Aucun combattant ne correspond. Modifie la recherche pour élargir tes critères.")}
            </StateMessage>
          )}
          {search.status === "done" &&
            search.data.results.map((r, i) => <OpponentCard key={r.fighter.id} result={r} featured={i === 0} />)}
        </div>
      </div>
    </ClubShell>
  );
}

function FilterRow({
  title,
  mobileTitle,
  extraMobile,
  desktopOnly,
  children,
}: {
  title: string;
  mobileTitle?: string;
  extraMobile?: React.ReactNode;
  desktopOnly?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className={`flex flex-col gap-2 min-[900px]:gap-2.5 ${desktopOnly ? "hidden min-[900px]:flex" : ""}`}>
      <span className={label}>
        {mobileTitle ? (
          <>
            <span className="min-[900px]:hidden">{mobileTitle}</span>
            <span className="hidden min-[900px]:inline">{title}</span>
          </>
        ) : (
          title
        )}
      </span>
      <div className="flex gap-2 overflow-x-auto pb-0.5 min-[900px]:flex-wrap min-[900px]:overflow-visible min-[900px]:pb-0">
        {children}
        {extraMobile && <span className="contents min-[900px]:hidden">{extraMobile}</span>}
      </div>
    </div>
  );
}

export default Results;
