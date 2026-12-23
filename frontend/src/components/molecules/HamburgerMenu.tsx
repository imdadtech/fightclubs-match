import { useEffect, useId, useRef, useState } from "react";
import { Link } from "react-router-dom";
import Button, { ButtonLink } from "../atoms/Buttons";
import { CloseIcon, MenuIcon } from "../atoms/NavIcons";

export interface MenuItem {
  to: string;
  label: string;
  /** L'action qui avance : une seule par menu (bouton rouge). */
  primary?: boolean;
}

/** Bouton « hamburger » qui ouvre un menu de liens. Se ferme au clic sur un lien ou à l'extérieur, et avec Échap. */
function HamburgerMenu({
  items,
  className = "",
}: {
  items: MenuItem[];
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      toggle.current?.focus();
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={root} className={`relative ${className}`}>
      <Button
        ref={toggle}
        variant="secondary"
        size="sm"
        flat
        aria-label={open ? "Fermer le menu" : "Ouvrir le menu"}
        aria-expanded={open}
        aria-controls={menuId}
        className="px-3"
        onClick={() => setOpen((v) => !v)}
      >
        {open ? <CloseIcon /> : <MenuIcon />}
      </Button>
      {open && (
        <nav
          id={menuId}
          aria-label="Menu"
          className="absolute top-full right-0 z-30 mt-2 flex w-60 flex-col gap-1 rounded-lg border-2 border-ink bg-surface-raised p-2 shadow-poster"
        >
          {items.map((item) =>
            item.primary ? (
              <ButtonLink
                key={item.to}
                to={item.to}
                size="sm"
                className="mt-1 w-full"
                onClick={() => setOpen(false)}
              >
                {item.label}
              </ButtonLink>
            ) : (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setOpen(false)}
                className="flex min-h-11 items-center rounded-md px-3 text-[16px] font-semibold text-ink no-underline hover:bg-surface-sunken hover:text-ink focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-ink"
              >
                {item.label}
              </Link>
            ),
          )}
        </nav>
      )}
    </div>
  );
}

export default HamburgerMenu;
