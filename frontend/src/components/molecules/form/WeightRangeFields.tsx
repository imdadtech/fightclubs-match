import { useState } from "react";
import TextField from "./TextField";
import { MAX_TOLERANCE_KG, MAX_WEIGHT_KG, MIN_WEIGHT_KG, parseTolerance, parseWeight } from "../../../lib/fighters";
import { t } from "../../../i18n";

interface WeightRangeFieldsProps {
  weight: string;
  tolerance: string;
  onChange: (patch: { weight?: string; tolerance?: string }) => void;
  className?: string;
}

/** Poids de l'adversaire recherché et écart toléré. L'erreur s'affiche en quittant le champ, pas pendant la saisie. */
function WeightRangeFields({ weight, tolerance, onChange, className = "" }: WeightRangeFieldsProps) {
  const [touched, setTouched] = useState({ weight: false, tolerance: false });

  return (
    <div className={`grid grid-cols-2 items-start gap-2.5 ${className}`}>
      <TextField
        label={t("Poids de l'adversaire (kg)")}
        inputMode="decimal"
        value={weight}
        placeholder={t("Ex. 71")}
        error={
          touched.weight && parseWeight(weight) === null
            ? t("Indique un poids entre {MIN_WEIGHT_KG} et {MAX_WEIGHT_KG} kg.", { MIN_WEIGHT_KG, MAX_WEIGHT_KG })
            : undefined
        }
        onBlur={() => setTouched((s) => ({ ...s, weight: true }))}
        onChange={(e) => onChange({ weight: e.target.value })}
      />
      <TextField
        label={t("Écart toléré (± kg)")}
        inputMode="decimal"
        value={tolerance}
        error={
          touched.tolerance && parseTolerance(tolerance) === null
            ? t("Indique un écart entre 0 et {MAX_TOLERANCE_KG} kg.", { MAX_TOLERANCE_KG })
            : undefined
        }
        onBlur={() => setTouched((s) => ({ ...s, tolerance: true }))}
        onChange={(e) => onChange({ tolerance: e.target.value })}
      />
    </div>
  );
}

export default WeightRangeFields;
