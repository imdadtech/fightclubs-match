/** Illustration « ring vide » : un combattant en pointillés à ajouter entre les cordes. */
function EmptyRingIllustration() {
  return (
    <svg
      viewBox="0 0 220 140"
      className="h-auto w-50 min-[900px]:w-60"
      aria-hidden="true"
      fill="none"
    >
      {/* Tapis */}
      <rect
        x="14"
        y="108"
        width="192"
        height="12"
        rx="6"
        fill="var(--color-surface-sunken)"
        stroke="var(--color-ink)"
        strokeWidth="2"
      />
      {/* Poteaux */}
      <path
        d="M30 108V34M190 108V34"
        stroke="var(--color-ink)"
        strokeWidth="4"
        strokeLinecap="round"
      />
      {/* Cordes */}
      <path
        d="M30 46H190"
        stroke="var(--color-red-deep)"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="M30 66H190"
        stroke="var(--color-ink)"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="M30 86H190"
        stroke="var(--color-red-deep)"
        strokeWidth="3"
        strokeLinecap="round"
      />
      {/* Combattant à venir */}
      <circle
        cx="110"
        cy="58"
        r="22"
        fill="var(--color-surface-raised)"
        stroke="var(--color-line-strong)"
        strokeWidth="2.5"
        strokeDasharray="5 5"
      />
      {/* Plus */}
      <circle
        cx="110"
        cy="58"
        r="12"
        fill="var(--color-red-deep)"
        stroke="var(--color-ink)"
        strokeWidth="2"
      />
      <path
        d="M110 52v12M104 58h12"
        stroke="#fff"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** Illustration « calendrier vide » : rien de prévu pour l'instant, une case en pointillés à venir. */
function EmptyCalendarIllustration() {
  const cols = [64, 88, 112, 136];
  const rows = [58, 80, 102];
  return (
    <svg
      viewBox="0 0 220 140"
      className="h-auto w-50 min-[900px]:w-60"
      aria-hidden="true"
      fill="none"
    >
      {/* Ombre dure, comme les boutons */}
      <rect
        x="54"
        y="24"
        width="120"
        height="104"
        rx="10"
        fill="var(--color-ink)"
      />
      {/* Feuille */}
      <rect
        x="50"
        y="20"
        width="120"
        height="104"
        rx="10"
        fill="var(--color-surface-raised)"
        stroke="var(--color-ink)"
        strokeWidth="2"
      />
      {/* En-tête */}
      <path
        d="M60 20H160A10 10 0 0 1 170 30V46H50V30A10 10 0 0 1 60 20Z"
        fill="var(--color-corner-red)"
        stroke="var(--color-ink)"
        strokeWidth="2"
      />
      {/* Anneaux */}
      <rect
        x="74"
        y="10"
        width="8"
        height="20"
        rx="4"
        fill="var(--color-surface-raised)"
        stroke="var(--color-ink)"
        strokeWidth="2"
      />
      <rect
        x="138"
        y="10"
        width="8"
        height="20"
        rx="4"
        fill="var(--color-surface-raised)"
        stroke="var(--color-ink)"
        strokeWidth="2"
      />
      {/* Jours vides */}
      {rows.flatMap((y) =>
        cols.map((x) => (
          <rect
            key={`${x}-${y}`}
            x={x}
            y={y}
            width="18"
            height="14"
            rx="3"
            fill="var(--color-surface-sunken)"
          />
        )),
      )}
      {/* Prochain événement, encore à venir */}
      <rect
        x="136"
        y="102"
        width="18"
        height="14"
        rx="3"
        fill="var(--color-surface-raised)"
        stroke="var(--color-line-strong)"
        strokeWidth="2"
        strokeDasharray="4 3"
      />
      {/* Ruban adhésif */}
      <rect
        x="144"
        y="12"
        width="46"
        height="14"
        rx="2"
        fill="var(--color-tape)"
        stroke="var(--color-ink)"
        strokeWidth="2"
        transform="rotate(18 167 19)"
      />
    </svg>
  );
}

/** Illustration « annonce introuvable » : une affiche scotchée avec un point d'interrogation. */
function MissingAnnouncementIllustration() {
  return (
    <svg
      viewBox="0 0 220 140"
      className="h-auto w-50 min-[900px]:w-60"
      aria-hidden="true"
      fill="none"
    >
      {/* Ombre dure */}
      <rect x="64" y="20" width="100" height="112" rx="8" fill="var(--color-ink)" />
      {/* Affiche */}
      <rect
        x="60"
        y="16"
        width="100"
        height="112"
        rx="8"
        fill="var(--color-surface-raised)"
        stroke="var(--color-ink)"
        strokeWidth="2"
      />
      {/* Titre en pointillés */}
      <path
        d="M76 36H144"
        stroke="var(--color-line-strong)"
        strokeWidth="6"
        strokeLinecap="round"
        strokeDasharray="10 8"
      />
      {/* Point d'interrogation */}
      <circle
        cx="110"
        cy="76"
        r="24"
        fill="var(--color-corner-red)"
        stroke="var(--color-ink)"
        strokeWidth="2"
      />
      <path
        d="M101 70a9 9 0 1 1 13 8c-3 2-4 4-4 7"
        stroke="#fff"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <circle cx="110" cy="93" r="2.5" fill="#fff" />
      {/* Lignes de texte vides */}
      <path
        d="M76 112H144"
        stroke="var(--color-line-strong)"
        strokeWidth="4"
        strokeLinecap="round"
        strokeDasharray="6 6"
      />
      {/* Ruban adhésif */}
      <rect
        x="88"
        y="8"
        width="44"
        height="14"
        rx="2"
        fill="var(--color-tape)"
        stroke="var(--color-ink)"
        strokeWidth="2"
        transform="rotate(-6 110 15)"
      />
    </svg>
  );
}

const illustrations = {
  ring: EmptyRingIllustration,
  calendar: EmptyCalendarIllustration,
  missing: MissingAnnouncementIllustration,
};

interface EmptyStateProps {
  title?: string;
  children?: string;
  /** `ring` (défaut) : quelque chose à ajouter ; `calendar` : rien de prévu pour l'instant ; `missing` : élément introuvable. */
  illustration?: keyof typeof illustrations;
}

/** État vide : illustration, titre court et phrase qui dit quoi faire. */
function EmptyState({
  title,
  children,
  illustration = "ring",
}: EmptyStateProps) {
  const Illustration = illustrations[illustration];
  return (
    <div
      role="status"
      className="flex flex-col items-center gap-3 rounded-2xl  px-6 py-8 text-center min-[900px]:gap-4 min-[900px]:py-12"
    >
      <Illustration />
      {title && (
        <h2 className="m-0 font-display text-[20px] leading-6 font-black min-[900px]:text-[24px] min-[900px]:leading-7">
          {title}
        </h2>
      )}
      {children && (
        <p className="m-0 max-w-[34ch] text-[15px] leading-5.5 text-ink-muted">
          {children}
        </p>
      )}
    </div>
  );
}

export default EmptyState;
