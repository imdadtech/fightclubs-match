import Button from "../../atoms/Buttons";
import FilterDropdown from "../form/FilterDropdown";
import { EVENT_TYPES, NO_EVENT_FILTER, isFiltering } from "../../../lib/events";
import type { EventFilter } from "../../../lib/events";
import { DISCIPLINES } from "../../../lib/fighters";
import { t } from "../../../i18n";

interface EventFiltersProps {
  value: EventFilter;
  onChange: (filter: EventFilter) => void;
}

/** Filtres des événements : types et disciplines (toutes celles gérées par FightClubs). Rien de coché = tout afficher. */
function EventFilters({ value, onChange }: EventFiltersProps) {
  return (
    <div className="flex flex-wrap items-center gap-2" role="group" aria-label={t("Filtrer les événements")}>
      <FilterDropdown label={t("Type")} options={EVENT_TYPES} value={value.types} onChange={(types) => onChange({ ...value, types })} />
      <FilterDropdown
        label={t("Discipline")}
        options={DISCIPLINES}
        value={value.disciplines}
        onChange={(disciplines) => onChange({ ...value, disciplines })}
      />
      {isFiltering(value) && (
        <Button variant="subtle" size="sm" onClick={() => onChange(NO_EVENT_FILTER)}>
          {t("Réinitialiser les filtres")}
        </Button>
      )}
    </div>
  );
}

export default EventFilters;
