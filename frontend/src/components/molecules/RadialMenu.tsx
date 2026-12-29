import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import type { CSSProperties, KeyboardEvent as ReactKeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { buttonClasses } from "../atoms/buttonClasses";
import { t } from "../../i18n";

export interface RadialMenuItem {
  label: string;
  /** Libellé complet pour les lecteurs d'écran (ex. « Retirer Karim Benali »). */
  ariaLabel?: string;
  /** Lien vers un autre écran… */
  to?: string;
  /** …ou action sur place. */
  onSelect?: () => void;
  /** Action destructrice : texte `red-deep`. */
  danger?: boolean;
  /** Action indisponible (ex. enregistrement en cours). */
  disabled?: boolean;
}

interface RadialMenuProps {
  items: RadialMenuItem[];
  /** Libellé du bouton déclencheur pour les lecteurs d'écran. */
  label: string;
  /**
   * Texte du déclencheur (ex. « Actions »), suivi des trois points : le bouton « ⋯ » devient une pilule et les actions se déploient vers la
   * droite, pour un menu placé en début de ligne.
   */
  text?: string;
}

const EXIT_MS = 280;
/** Marge minimale entre les actions et les bords de l'écran. */
const EDGE = 12;
/** Demi-hauteur d'une action (bouton `sm` de 44 px). */
const HALF_ITEM = 22;

const roundButton = `${buttonClasses({ variant: "secondary", size: "sm" })} size-11 flex-none !px-0`;

function DotsIcon({ open }: { open: boolean }) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={`transition-transform duration-200 motion-reduce:transition-none ${open ? "rotate-90" : ""}`}
    >
      <circle cx="5" cy="12" r="2.2" />
      <circle cx="12" cy="12" r="2.2" />
      <circle cx="19" cy="12" r="2.2" />
    </svg>
  );
}

/**
 * Bouton rond qui déploie ses actions en demi-cercle vers la gauche (il est placé en bout de ligne), ou pilule `text`
 * qui les déploie vers la droite.
 * Les actions sortent du bouton une à une, sur un voile qui atténue la page ; Échap, un clic sur le voile,
 * un défilement ou un redimensionnement les referment.
 * Rendu dans un portail pour ne pas être rogné par un conteneur `overflow-hidden`.
 */
function RadialMenu({ items, label, text }: RadialMenuProps) {
  const triggerClass = text ? `${buttonClasses({ variant: "secondary" })} gap-2` : roundButton;
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);
  // x, y : centre du bouton ; width : sa largeur ; arcY : centre du demi-cercle, recalé pour rester dans l'écran.
  const [anchor, setAnchor] = useState({ x: 0, y: 0, width: 0, arcY: 0, radius: 68 });
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const timer = useRef<number | undefined>(undefined);
  const menuId = useId();

  const close = useCallback((refocus = false) => {
    setOpen(false);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setMounted(false), EXIT_MS);
    if (refocus) triggerRef.current?.focus();
  }, []);

  const show = () => {
    const rect = triggerRef.current!.getBoundingClientRect();
    const radius = window.innerWidth < 900 ? 60 : 68;
    const y = rect.top + rect.height / 2;
    const reach = radius + HALF_ITEM + EDGE;
    setAnchor({ x: rect.left + rect.width / 2, y, width: rect.width, arcY: Math.min(Math.max(y, reach), window.innerHeight - reach), radius });
    window.clearTimeout(timer.current);
    // Rouvert pendant qu'il se referme : il est encore monté, on le redéploie directement.
    if (mounted) setOpen(true);
    else setMounted(true);
  };

  // Ouverture : on monte d'abord le menu replié, puis on le déploie à l'image suivante pour animer.
  useLayoutEffect(() => {
    if (!mounted) return;
    const frame = requestAnimationFrame(() => setOpen(true));
    return () => cancelAnimationFrame(frame);
  }, [mounted]);

  useEffect(() => {
    if (!open) return;
    menuRef.current?.querySelector<HTMLElement>("[role=menuitem]")?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close(true);
    };
    const onMove = () => close();
    document.addEventListener("keydown", onKey);
    window.addEventListener("scroll", onMove, true);
    window.addEventListener("resize", onMove);
    return () => {
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", onMove, true);
      window.removeEventListener("resize", onMove);
    };
  }, [open, close]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  // Flèches haut/bas : passer d'une action à l'autre.
  const onMenuKey = (e: ReactKeyboardEvent) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    const nodes = [...(menuRef.current?.querySelectorAll<HTMLElement>("[role=menuitem]") ?? [])];
    const i = nodes.indexOf(document.activeElement as HTMLElement);
    nodes[(i + (e.key === "ArrowDown" ? 1 : nodes.length - 1)) % nodes.length]?.focus();
  };

  // Demi-cercle ouvert vers la gauche : de haut (90°) en bas (270°), en passant par la gauche (180°).
  // Avec deux actions, elles se placent en haut à gauche (135°) et en bas à gauche (225°).
  // Chaque action est accrochée par son bord droit sur l'arc, pour ne jamais dépasser à droite du bouton.
  const [from, to] = items.length <= 2 ? [0.75 * Math.PI, 1.25 * Math.PI] : [Math.PI / 2, 1.5 * Math.PI];
  // Vers la droite, tout est en miroir : les actions s'accrochent par leur bord gauche.
  const side = text ? 1 : -1;
  // Départ du demi-cercle : le centre du bouton rond, ou le bout droit de la pilule (pour ne pas la recouvrir).
  const originX = text ? anchor.x + anchor.width / 2 - HALF_ITEM : anchor.x;
  const position = (i: number): CSSProperties => {
    const angle = items.length === 1 ? Math.PI : from + ((to - from) * i) / (items.length - 1);
    const dx = -side * Math.cos(angle) * anchor.radius;
    const dy = -Math.sin(angle) * anchor.radius;
    return {
      transform: open
        ? `translate(calc(${text ? "0%" : "-100%"} + ${dx.toFixed(1)}px), calc(-50% + ${dy.toFixed(1)}px)) scale(1)`
        : `translate(-50%, calc(-50% + ${(anchor.y - anchor.arcY).toFixed(1)}px)) scale(0.3)`,
      opacity: open ? 1 : 0,
      transitionDelay: `${(open ? i : items.length - 1 - i) * 45}ms`,
    };
  };

  const itemClass = (item: RadialMenuItem) =>
    `${buttonClasses({ variant: "secondary", size: "sm", disabled: item.disabled })} whitespace-nowrap ${
      item.danger && !item.disabled ? "!text-red-deep" : ""
    }`;

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={mounted ? menuId : undefined}
        onClick={show}
        className={triggerClass}
      >
        {text}
        <DotsIcon open={false} />
      </button>

      {mounted &&
        createPortal(
          <div ref={menuRef}>
            <div
              aria-hidden="true"
              onClick={() => close()}
              className={`fixed inset-0 z-50 bg-ink/25 transition-opacity duration-200 motion-reduce:transition-none ${
                open ? "opacity-100" : "pointer-events-none opacity-0"
              }`}
            />
            {/* Copie du bouton au-dessus du voile : il reste visible et referme le menu. */}
            <div className="fixed z-50" style={{ left: anchor.x, top: anchor.y, transform: "translate(-50%, -50%)" }}>
              <button
                type="button"
                aria-label={t("Fermer les actions")}
                onClick={() => close(true)}
                className={`${triggerClass} !bg-ink !text-on-ink ${open ? "" : "pointer-events-none"}`}
              >
                {text}
                <DotsIcon open={open} />
              </button>
            </div>
            <div
              id={menuId}
              role="menu"
              aria-label={label}
              onKeyDown={onMenuKey}
              className="pointer-events-none fixed z-50"
              style={{ left: originX, top: anchor.arcY }}
            >
              {items.map((item, i) => {
                const common = {
                  role: "menuitem",
                  "aria-label": item.ariaLabel,
                  tabIndex: open ? 0 : -1,
                  className: itemClass(item),
                };
                return (
                  <div
                    key={item.label}
                    className={`absolute top-0 left-0 transition-[transform,opacity] duration-[280ms] ease-[cubic-bezier(0.34,1.56,0.64,1)] motion-reduce:transition-none ${
                      open ? "pointer-events-auto" : ""
                    }`}
                    style={position(i)}
                  >
                    {item.to ? (
                      <Link {...common} to={item.to} onClick={() => close()}>
                        {item.label}
                      </Link>
                    ) : (
                      <button
                        {...common}
                        type="button"
                        disabled={item.disabled}
                        onClick={() => {
                          close();
                          item.onSelect?.();
                        }}
                      >
                        {item.label}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}

export default RadialMenu;
