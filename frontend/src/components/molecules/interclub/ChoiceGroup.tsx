import type { ReactNode } from "react";
import Chip from "../../atoms/Chip";

interface ChoiceGroupProps<T extends string> {
  label: string;
  hint?: string;
  options: { value: T; label: ReactNode }[];
  value: T | null;
  onChange: (value: T) => void;
  error?: string;
}

/** Choix unique parmi des puces (club, catégorie d'âge). Les puces passent à la ligne si besoin. */
function ChoiceGroup<T extends string>({ label, hint, options, value, onChange, error }: ChoiceGroupProps<T>) {
  return (
    <div role="group" aria-label={label} className="flex flex-col gap-2">
      <span className="text-[13px] font-bold">
        {label}
        {hint && <span className="font-medium text-ink-muted"> {hint}</span>}
      </span>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <Chip key={o.value} active={value === o.value} onClick={() => onChange(o.value)}>
            {o.label}
          </Chip>
        ))}
      </div>
      {error && (
        <p role="alert" className="m-0 text-[14px] leading-5 font-bold text-red-deep">
          {error}
        </p>
      )}
    </div>
  );
}

export default ChoiceGroup;
