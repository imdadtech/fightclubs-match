import { useId, useState } from "react";
import { intlLocale, t } from "../../../i18n";

interface BirthDateFieldProps {
  label: string;
  /** Date ISO `AAAA-MM-JJ`, ou chaîne vide tant qu'elle est incomplète. */
  value: string;
  /** Plus ancienne et plus récente dates acceptées (ISO) : bornent la liste des années. */
  min: string;
  max: string;
  error?: string;
  className?: string;
  onChange: (value: string) => void;
}

const MONTHS = Array.from({ length: 12 }, (_, i) =>
  new Date(Date.UTC(2000, i, 1)).toLocaleDateString(intlLocale, { month: "long", timeZone: "UTC" }),
);

const pad = (n: number) => String(n).padStart(2, "0");
const daysIn = (year: number, month: number) => new Date(year, month, 0).getDate();

const split = (iso: string) => {
  const [y = "", m = "", d = ""] = iso.split("-");
  return { year: y, month: m ? String(Number(m)) : "", day: d ? String(Number(d)) : "" };
};

/**
 * Date de naissance en trois listes (jour, mois, année).
 * Le sélecteur de date natif de iOS ignore `min`/`max` et propose l'année en cours et le futur ;
 * ici, seules les années autorisées sont proposées.
 */
function BirthDateField({ label, value, min, max, error, className = "", onChange }: BirthDateFieldProps) {
  const id = useId();
  const errorId = `${id}-error`;
  const [parts, setParts] = useState(() => split(value));
  const [lastValue, setLastValue] = useState(value);

  // Resynchronise si la valeur change depuis l'extérieur (ex. réinitialisation du formulaire).
  if (value !== lastValue) {
    setLastValue(value);
    if (value !== "" || parts.year + parts.month + parts.day === "") setParts(split(value));
  }

  const maxYear = Number(max.slice(0, 4));
  const minYear = Number(min.slice(0, 4));
  const years = Array.from({ length: maxYear - minYear + 1 }, (_, i) => maxYear - i);

  const update = (patch: Partial<typeof parts>) => {
    const next = { ...parts, ...patch };
    // Ramène le jour dans le mois choisi (31 février → 28 ou 29).
    if (next.day && next.month && next.year) {
      const last = daysIn(Number(next.year), Number(next.month));
      if (Number(next.day) > last) next.day = String(last);
    }
    setParts(next);
    const complete = next.day && next.month && next.year;
    const iso = complete ? `${next.year}-${pad(Number(next.month))}-${pad(Number(next.day))}` : "";
    setLastValue(iso);
    onChange(iso);
  };

  const dayCount = parts.month && parts.year ? daysIn(Number(parts.year), Number(parts.month)) : 31;
  const a11y = { "aria-invalid": !!error, "aria-describedby": error ? errorId : undefined };
  const selectClass = "px-3 pr-8";

  return (
    <fieldset className={`m-0 flex min-w-0 flex-col gap-1.5 border-0 p-0 ${className}`}>
      <legend className="mb-1.5 p-0 text-[13px] font-bold text-ink">{label}</legend>
      <div className="grid grid-cols-[1fr_1.6fr_1.2fr] gap-2">
        <select
          aria-label={t("{label} : jour", { label })}
          className={selectClass}
          value={parts.day}
          onChange={(e) => update({ day: e.target.value })}
          {...a11y}
        >
          <option value="">{t("Jour")}</option>
          {Array.from({ length: dayCount }, (_, i) => (
            <option key={i + 1} value={i + 1}>
              {i + 1}
            </option>
          ))}
        </select>
        <select
          aria-label={t("{label} : mois", { label })}
          className={selectClass}
          value={parts.month}
          onChange={(e) => update({ month: e.target.value })}
          {...a11y}
        >
          <option value="">{t("Mois")}</option>
          {MONTHS.map((m, i) => (
            <option key={m} value={i + 1}>
              {m}
            </option>
          ))}
        </select>
        <select
          aria-label={t("{label} : année", { label })}
          className={selectClass}
          value={parts.year}
          onChange={(e) => update({ year: e.target.value })}
          {...a11y}
        >
          <option value="">{t("Année")}</option>
          {years.map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </select>
      </div>
      {error && (
        <p id={errorId} role="alert" className="m-0 text-[14px] leading-5 font-bold text-red-deep">
          {error}
        </p>
      )}
    </fieldset>
  );
}

export default BirthDateField;
