import Button from "../../atoms/Buttons";
import ChipGroup from "../form/ChipGroup";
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
    <div
      className="flex flex-col gap-3 rounded-lg bg-surface-raised p-4 shadow-soft min-[900px]:p-5"
      role="group"
      aria-label={t("Filtrer les événements")}
    >
      <ChipGroup
        label={t("Type")}
        options={EVENT_TYPES.map((t) => t.label)}
        value={value.types.map(
          (t) => EVENT_TYPES.find((x) => x.value === t)!.label,
        )}
        onChange={(labels) =>
          onChange({
            ...value,
            types: EVENT_TYPES.filter((t) => labels.includes(t.label)).map(
              (t) => t.value,
            ),
          })
        }
      />
      <ChipGroup
        label={t("Discipline")}
        options={DISCIPLINES.map((d) => d.label)}
        value={value.disciplines.map(
          (d) => DISCIPLINES.find((x) => x.value === d)!.label,
        )}
        onChange={(labels) =>
          onChange({
            ...value,
            disciplines: DISCIPLINES.filter((d) =>
              labels.includes(d.label),
            ).map((d) => d.value),
          })
        }
      />
      {isFiltering(value) && (
        <Button
          variant="subtle"
          size="sm"
          className="self-start px-0"
          onClick={() => onChange(NO_EVENT_FILTER)}
        >
          {t("Réinitialiser les filtres")}
        </Button>
      )}
    </div>
  );
}

export default EventFilters;
