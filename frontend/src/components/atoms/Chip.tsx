import type { ButtonHTMLAttributes, ReactNode } from "react";

interface ChipProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> {
  active: boolean;
  children: ReactNode;
  /**
   * choice : puce de choix, coche « ✓ » en préfixe quand elle est active.
   * tab : onglet (un par club), sans coche ; sur mobile il se partage la ligne, texte 12 px.
   */
  variant?: "choice" | "tab";
}

/** Puce : active = fond ink ; inactive = fond blanc, bordure line-strong. */
function Chip({ active, children, variant = "choice", className = "", type = "button", ...props }: ChipProps) {
  const size =
    variant === "tab"
      ? "min-w-0 flex-1 px-1.5 text-[12px] min-[900px]:flex-none min-[900px]:px-4.5 min-[900px]:text-[14px]"
      : "flex-none px-4 text-[14px]";
  return (
    <button
      type={type}
      aria-pressed={active}
      className={
        `min-h-11 cursor-pointer rounded-pill border-2 font-sans font-semibold ${size} ` +
        "focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-ink " +
        (active ? "border-ink bg-ink text-canvas" : "border-line-strong bg-surface-raised text-ink") +
        (className ? ` ${className}` : "")
      }
      {...props}
    >
      {active && variant === "choice" ? <>✓ {children}</> : children}
    </button>
  );
}

export default Chip;
