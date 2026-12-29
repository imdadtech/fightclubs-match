import Pill from "../../atoms/Pill";
import type { Compatibility } from "../../../lib/interclub";
import { t } from "../../../i18n";

const verdicts: Record<Compatibility, { tone: "success" | "tape" | "red"; label: string }> = {
  very: { tone: "success", label: t("✓ Très compatible") },
  check: { tone: "tape", label: t("Compatible · à vérifier") },
  out: { tone: "red", label: t("Hors seuils") },
  sex: { tone: "red", label: t("Sexe à vérifier") },
};

/** Verdict de rapprochement de deux boxeurs. */
function Verdict({ level }: { level: Compatibility }) {
  const { tone, label } = verdicts[level];
  return <Pill tone={tone}>{label}</Pill>;
}

export default Verdict;
