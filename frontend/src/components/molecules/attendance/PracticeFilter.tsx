import Chip from "../../atoms/Chip";
import Pill from "../../atoms/Pill";
import { countByPractice } from "../../../lib/attendance";
import type { Practice } from "../../../lib/attendance";
import { t } from "../../../i18n";

const OPTIONS: { value: Practice; label: string }[] = [
  { value: "all", label: t("Tous") },
  { value: "competitors", label: t("Compétiteurs") },
  { value: "leisure", label: t("Loisirs") },
];

/** Compétiteur : l'adhérent a une fiche combattant ; sinon il pratique en loisir. */
export function PracticePill({ competitor }: { competitor: boolean }) {
  return competitor ? <Pill tone="red">{t("Compétiteur")}</Pill> : <Pill tone="neutral">{t("Loisir")}</Pill>;
}

/** Filtre « Tous / Compétiteurs / Loisirs », avec le décompte de chacun sur la liste donnée. */
function PracticeFilter({ competitors, value, onChange }: { competitors: boolean[]; value: Practice; onChange: (practice: Practice) => void }) {
  const counts = countByPractice(competitors);
  return (
    <div role="group" aria-label={t("Pratique")} className="flex flex-wrap gap-2">
      {OPTIONS.map((o) => (
        <Chip key={o.value} active={value === o.value} onClick={() => onChange(o.value)}>
          {o.label} ({counts[o.value]})
        </Chip>
      ))}
    </div>
  );
}

export default PracticeFilter;
