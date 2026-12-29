import LanguageSelect from "./LanguageSelect";
import { useEffect, useId, useRef, useState } from "react";
import { Link } from "react-router-dom";
import AppLogo from "../atoms/AppLogo";
import Button, { ButtonLink } from "../atoms/Buttons";
import { CloseIcon, MenuIcon } from "../atoms/NavIcons";
import { t } from "../../i18n";

export interface MenuItem {
  to: string;
  label: string;
  /** L'action qui avance : une seule par menu (bouton rouge). */
  primary?: boolean;
}

const FOCUSABLE = "a[href], button:not([disabled])";

/**
 * Bouton « hamburger » qui ouvre un menu plein écran, liens centrés. Se ferme au clic sur un lien, avec le bouton
 * de fermeture ou avec Échap ; le défilement de la page est bloqué et le focus reste dans le menu tant qu'il est ouvert.
 */
function HamburgerMenu({
  items,
  className = "",
}: {
  items: MenuItem[];
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const titleId = useId();

  const close = () => {
    setOpen(false);
    toggle.current?.focus();
  };

  useEffect(() => {
    if (!open) return;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panel.current?.querySelector<HTMLElement>(FOCUSABLE)?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") return close();
      if (e.key !== "Tab") return;
      // Le focus ne sort pas du menu : Tab sur le dernier élément revient au premier, et inversement.
      const focusable = [
        ...(panel.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? []),
      ];
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = overflow;
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className={className}>
      <Button
        ref={toggle}
        variant="secondary"
        size="sm"
        flat
        aria-label={t("Ouvrir le menu")}
        aria-haspopup="dialog"
        aria-expanded={open}
        className="px-3"
        onClick={() => setOpen(true)}
      >
        <MenuIcon />
      </Button>
      {open && (
        <div
          ref={panel}
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          className="fixed inset-0 z-50 flex flex-col bg-canvas text-ink"
        >
          <div className="flex items-center justify-between gap-3 px-4 py-4">
            <AppLogo className="text-[22px]" />
            <Button
              variant="secondary"
              size="sm"
              flat
              aria-label={t("Fermer le menu")}
              className="px-3"
              onClick={close}
            >
              <CloseIcon />
            </Button>
          </div>
          <nav
            aria-labelledby={titleId}
            className="flex flex-1 flex-col items-center justify-center gap-4 px-8 pb-16"
          >
            <h2 id={titleId} className="sr-only">
              {t("Menu")}
            </h2>
            {items.map((item) =>
              item.primary ? (
                <ButtonLink
                  key={item.to}
                  to={item.to}
                  size="lg"
                  className="mt-4 w-full max-w-72"
                  onClick={() => setOpen(false)}
                >
                  {item.label}
                </ButtonLink>
              ) : (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setOpen(false)}
                  className="flex min-h-12 items-center text-[20px] leading-7 font-semibold text-ink no-underline underline-offset-4 hover:text-ink hover:underline focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-ink"
                >
                  {item.label}
                </Link>
              ),
            )}
            <LanguageSelect className="mt-4" />
          </nav>
        </div>
      )}
    </div>
  );
}

export default HamburgerMenu;
