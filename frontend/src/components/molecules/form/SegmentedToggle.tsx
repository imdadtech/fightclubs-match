interface SegmentedToggleProps<T extends string> {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}

/**
 * Choix entre deux options dans une pilule à bordure ink : l'option choisie est en `corner-red`.
 * Mobile : les options se partagent la largeur ; desktop : largeur du libellé (padding 22 px).
 */
function SegmentedToggle<T extends string>({ label, options, value, onChange, className = "" }: SegmentedToggleProps<T>) {
  return (
    <div role="radiogroup" aria-label={label} className={`flex rounded-pill border-2 border-ink bg-surface-raised p-0.75 ${className}`}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(o.value)}
            className={
              "min-h-11 min-w-0 flex-1 cursor-pointer rounded-pill border-0 px-2 font-sans text-[15px] leading-4.75 font-bold min-[900px]:flex-none min-[900px]:px-5.5 " +
              "focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-ink " +
              (active ? "bg-corner-red text-on-red" : "bg-transparent text-ink")
            }
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

export default SegmentedToggle;
