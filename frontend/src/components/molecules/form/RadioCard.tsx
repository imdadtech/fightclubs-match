interface RadioCardProps {
  name: string;
  value: string;
  checked: boolean;
  onChange: () => void;
  title: string;
  description: string;
}

/** Choix radio en carte (64 px min) : bordure 2 px `ink` si choisi, `line` sinon ; rond de 22 px avec point `corner-red`. */
function RadioCard({ name, value, checked, onChange, title, description }: RadioCardProps) {
  return (
    <label
      className={
        "flex min-h-16 cursor-pointer items-center gap-3 rounded-2xl border-2 bg-surface-raised px-3.5 py-2.5 min-[900px]:px-4.5 " +
        "has-focus-visible:outline-3 has-focus-visible:outline-offset-3 has-focus-visible:outline-ink " +
        (checked ? "border-ink" : "border-line")
      }
    >
      <input type="radio" name={name} value={value} checked={checked} onChange={onChange} className="sr-only" />
      <span
        aria-hidden="true"
        className={`grid size-5.5 flex-none place-items-center rounded-full border-2 bg-surface-raised ${checked ? "border-ink" : "border-line-strong"}`}
      >
        {checked && <span className="size-2.5 rounded-full bg-corner-red" />}
      </span>
      <span className="flex flex-col gap-0.5">
        <strong className="text-[15px]">{title}</strong>
        <span className="text-[12px] leading-4 font-medium text-ink-muted">{description}</span>
      </span>
    </label>
  );
}

export default RadioCard;
