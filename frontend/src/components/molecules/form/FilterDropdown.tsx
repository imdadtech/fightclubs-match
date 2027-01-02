import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import Button from "../../atoms/Buttons";

interface FilterDropdownProps<T extends string> {
  label: string;
  options: { value: T; label: string }[];
  value: T[];
  onChange: (value: T[]) => void;
}

/**
 * Filtre compact : un bouton qui ouvre une liste d'options cochables ; le nombre d'options cochées s'affiche sur le
 * bouton. Se ferme avec Échap, au clic à côté ou quand le focus en sort. Rien de coché = tout afficher.
 */
function FilterDropdown<T extends string>({ label, options, value, onChange }: FilterDropdownProps<T>) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const panelId = useId();

  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    const escape = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      root.current?.querySelector("button")?.focus();
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  // La liste s'ouvre sous le bouton ; près du bord droit, elle est décalée pour rester entière à l'écran.
  useLayoutEffect(() => {
    const node = panel.current;
    if (!node) return;
    const overflow = node.getBoundingClientRect().right - (document.documentElement.clientWidth - 8);
    if (overflow > 0) node.style.left = `${-overflow}px`;
  }, [open]);

  const toggle = (option: T) => onChange(value.includes(option) ? value.filter((v) => v !== option) : [...value, option]);

  return (
    <div
      ref={root}
      className="relative"
      // Sans cible (clic dans le vide, Safari au clic sur une case), le focus n'est pas parti ailleurs.
      onBlur={(e) => e.relatedTarget && !e.currentTarget.contains(e.relatedTarget) && setOpen(false)}
    >
      <Button variant="secondary" size="sm" flat aria-expanded={open} aria-controls={open ? panelId : undefined} onClick={() => setOpen(!open)}>
        {value.length > 0 ? `${label} (${value.length})` : label}
        <span aria-hidden="true" className="ml-2">
          {open ? "▴" : "▾"}
        </span>
      </Button>
      {open && (
        <div
          ref={panel}
          id={panelId}
          role="group"
          aria-label={label}
          className="absolute top-full left-0 z-20 mt-2 flex max-h-80 w-64 flex-col overflow-y-auto rounded-lg border-2 border-ink bg-surface-raised p-2 shadow-poster"
        >
          {options.map((o) => (
            <label key={o.value} className="flex min-h-11 flex-none cursor-pointer items-center gap-3 rounded-md px-2 text-[15px] font-semibold hover:bg-surface-sunken">
              <input type="checkbox" checked={value.includes(o.value)} onChange={() => toggle(o.value)} className="m-0 size-5 flex-none accent-ink" />
              {o.label}
            </label>
          ))}
        </div>
      )}
    </div>
  );
}

export default FilterDropdown;
