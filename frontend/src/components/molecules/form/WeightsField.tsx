import { useId, useState } from "react";
import Button from "../../atoms/Buttons";
import Chip from "../../atoms/Chip";
import { MAX_WEIGHT_KG, MIN_WEIGHT_KG, formatWeight, parseWeight } from "../../../lib/fighters";
import { t } from "../../../i18n";

const MAX_WEIGHTS = 12;

interface WeightsFieldProps {
  label: string;
  hint?: string;
  value: number[];
  onChange: (value: number[]) => void;
  error?: string;
  className?: string;
}

/** Poids en kg saisis un par un (champ nombre + « Ajouter ») ; chaque poids ajouté est une puce qu'on retire d'un clic. */
function WeightsField({ label, hint, value, onChange, error, className = "" }: WeightsFieldProps) {
  const id = useId();
  const [input, setInput] = useState("");
  const [inputError, setInputError] = useState<string>();

  /** Ajoute le poids saisi ; renvoie sans rien dire si le champ est vide (blur, Entrée). */
  const add = () => {
    if (!input.trim()) return;
    const kg = parseWeight(input);
    if (kg === null) {
      setInputError(t("Indique un poids entre {MIN_WEIGHT_KG} et {MAX_WEIGHT_KG} kg.", { MIN_WEIGHT_KG, MAX_WEIGHT_KG }));
      return;
    }
    if (value.length >= MAX_WEIGHTS && !value.includes(kg)) {
      setInputError(t("{MAX_WEIGHTS} poids au maximum.", { MAX_WEIGHTS }));
      return;
    }
    onChange([...new Set([...value, kg])].sort((a, b) => a - b));
    setInput("");
    setInputError(undefined);
  };

  const shownError = inputError ?? error;

  return (
    <div className={`flex flex-col gap-2 ${className}`}>
      <label htmlFor={id} className="text-[13px] font-bold">
        {label}
        {hint && <span className="font-medium text-ink-muted"> {hint}</span>}
      </label>
      <div className="flex gap-2">
        <input
          id={id}
          type="number"
          inputMode="decimal"
          min={MIN_WEIGHT_KG}
          max={MAX_WEIGHT_KG}
          step="0.1"
          placeholder={t("Ex. 71")}
          value={input}
          aria-invalid={!!shownError}
          className="min-w-0 flex-1"
          onChange={(e) => {
            setInput(e.target.value);
            setInputError(undefined);
          }}
          onBlur={add}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              add();
            }
          }}
        />
        <Button variant="secondary" className="flex-none px-5" onClick={add}>
          {t("Ajouter")}
        </Button>
      </div>
      {value.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {value.map((kg) => (
            <Chip key={kg} active aria-label={t("Retirer {name}", { name: formatWeight(kg) })} onClick={() => onChange(value.filter((w) => w !== kg))}>
              {formatWeight(kg)} ×
            </Chip>
          ))}
        </div>
      )}
      {shownError && (
        <p role="alert" className="m-0 text-[14px] leading-5 font-bold text-red-deep">
          {shownError}
        </p>
      )}
    </div>
  );
}

export default WeightsField;
