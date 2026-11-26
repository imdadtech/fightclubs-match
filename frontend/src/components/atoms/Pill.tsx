import type { ReactNode } from "react";
export type PillTone = "tape" | "blue" | "red" | "success" | "neutral" | "muted";

const tones: Record<PillTone, string> = {
  tape: "bg-tape-tint text-ink",
  blue: "bg-blue-tint text-corner-blue",
  red: "bg-red-tint text-red-deep",
  success: "bg-success-tint text-success",
  neutral: "bg-surface-sunken text-ink",
  muted: "bg-surface-sunken text-ink-muted",
};

/** Pastille d'information (catégorie, verdict, origine, statut) : jamais cliquable. */
function Pill({ tone, children }: { tone: PillTone; children: ReactNode }) {
  return (
    <span className={`inline-block rounded-pill px-2.5 py-0.75 text-[12px] leading-normal font-bold whitespace-nowrap ${tones[tone]}`}>
      {children}
    </span>
  );
}

export default Pill;
