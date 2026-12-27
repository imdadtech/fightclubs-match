/** Illustrations du module Présences, dans le style des autres états vides (trait ink, aplats). */

const ink = "var(--color-ink)";
const paper = "var(--color-surface-raised)";
const red = "var(--color-corner-red)";
const tape = "var(--color-tape)";
const success = "var(--color-success)";

/** Grande illustration : la feuille d'appel et le coup de sifflet. */
export function RollCallIllustration() {
  return (
    <svg viewBox="0 0 220 150" className="h-auto w-52 min-[900px]:w-64" aria-hidden="true" fill="none">
      <rect x="54" y="22" width="112" height="122" rx="10" fill={ink} />
      <rect x="50" y="18" width="112" height="122" rx="10" fill={paper} stroke={ink} strokeWidth="2" />
      <rect x="84" y="8" width="44" height="20" rx="6" fill={tape} stroke={ink} strokeWidth="2" />
      {[50, 80, 110].map((y, i) => (
        <g key={y}>
          <circle cx="72" cy={y} r="9" fill="var(--color-surface-sunken)" stroke={ink} strokeWidth="2" />
          <path d={`M90 ${y}h32`} stroke="var(--color-line-strong)" strokeWidth="5" strokeLinecap="round" />
          <circle cx="142" cy={y} r="10" fill={i === 2 ? red : success} stroke={ink} strokeWidth="2" />
          <path
            d={i === 2 ? `M138 ${y - 4}l8 8M146 ${y - 4}l-8 8` : `M137 ${y}l4 4 6-7`}
            stroke="#fff"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      ))}
      {/* Sifflet */}
      <path d="M162 108h30v10h-10a14 14 0 1 1-20-10Z" fill={red} stroke={ink} strokeWidth="2" strokeLinejoin="round" />
      <circle cx="172" cy="122" r="4" fill={paper} stroke={ink} strokeWidth="2" />
    </svg>
  );
}

const small = { viewBox: "0 0 48 48", className: "size-12 flex-none", "aria-hidden": true, fill: "none" } as const;

/** Appel rapide : un doigt qui coche. */
export const QuickIllustration = () => (
  <svg {...small}>
    <circle cx="24" cy="24" r="21" fill="var(--color-tape-tint)" stroke={ink} strokeWidth="2" />
    <path d="M26 9 14 27h9l-2 12 13-19h-9Z" fill={tape} stroke={ink} strokeWidth="2" strokeLinejoin="round" />
  </svg>
);

/** Assiduité : des barres qui montent. */
export const ProgressIllustration = () => (
  <svg {...small}>
    <circle cx="24" cy="24" r="21" fill="var(--color-success-tint)" stroke={ink} strokeWidth="2" />
    <path d="M13 34V27h5v7Zm8 0V21h5v13Zm8 0V14h5v20Z" fill={success} stroke={ink} strokeWidth="2" strokeLinejoin="round" />
  </svg>
);

/** Décrochage : une cloche d'alerte. */
export const AlertIllustration = () => (
  <svg {...small}>
    <circle cx="24" cy="24" r="21" fill="var(--color-red-tint)" stroke={ink} strokeWidth="2" />
    <path d="M15 31c3-3 2-7 3-11a6 6 0 0 1 12 0c1 4 0 8 3 11Z" fill={red} stroke={ink} strokeWidth="2" strokeLinejoin="round" />
    <path d="M21 35a3 3 0 0 0 6 0" stroke={ink} strokeWidth="2" strokeLinecap="round" />
  </svg>
);

/** Combattants : un gant de boxe. */
export const GloveIllustration = () => (
  <svg {...small}>
    <circle cx="24" cy="24" r="21" fill="var(--color-surface-sunken)" stroke={ink} strokeWidth="2" />
    <path
      d="M16 30V18a7 7 0 0 1 7-7h4a7 7 0 0 1 7 7v4c0 4-3 8-7 8Z"
      fill={red}
      stroke={ink}
      strokeWidth="2"
      strokeLinejoin="round"
    />
    <path d="M16 22h6a3 3 0 0 1 0 6h-2" stroke={ink} strokeWidth="2" strokeLinecap="round" />
    <rect x="17" y="30" width="14" height="7" rx="2" fill={paper} stroke={ink} strokeWidth="2" />
  </svg>
);
