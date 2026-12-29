import { useState } from "react";
import Button from "../atoms/Buttons";
import { t } from "../../i18n";

/** « 0612345601 » → « 06 12 34 56 78 » (les autres formats sont laissés tels quels). */
export const formatPhone = (v: string) => (/^0\d{9}$/.test(v) ? v.replace(/(\d{2})(?=\d)/g, "$1 ") : v);

function ContactRow({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  const [copied, setCopied] = useState(false);
  const shown = value.includes("@") ? value : formatPhone(value);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(shown);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Presse-papiers indisponible : la valeur reste affichée, on peut la sélectionner.
    }
  };
  return (
    <div
      className={`flex items-center gap-3 rounded-2xl bg-surface-raised px-3.5 py-3 min-[900px]:gap-3.5 min-[900px]:px-5 min-[900px]:py-4 ${
        highlight ? "border-2 border-ink shadow-[3px_3px_0_0_var(--color-ink)]" : "border border-line"
      }`}
    >
      <div className="min-w-0 flex-1">
        <div className={`text-[12px] font-bold min-[900px]:text-[13px] ${highlight ? "text-success" : "text-ink-muted"}`}>{label}</div>
        <div
          className={`leading-5.5 wrap-anywhere min-[900px]:leading-6.5 ${
            highlight ? "text-[16px] font-bold min-[900px]:text-[18px]" : "text-[15px] font-semibold"
          }`}
        >
          {shown}
        </div>
      </div>
      <Button size="sm" variant={highlight ? "primary" : "secondary"} flat className="px-3.5 min-[900px]:min-h-12 min-[900px]:px-5 min-[900px]:text-[15px]" onClick={copy}>
        {copied ? t("Copié") : t("Copier")}
      </Button>
    </div>
  );
}

export default ContactRow;
