import Pill from "../../atoms/Pill";
import type { Compatibility } from "../../../lib/interclub";

const verdicts: Record<Compatibility, { tone: "success" | "tape" | "red"; label: string }> = {
  very: { tone: "success", label: "✓ Très compatible" },
  check: { tone: "tape", label: "Compatible · à vérifier" },
  out: { tone: "red", label: "Hors seuils" },
  sex: { tone: "red", label: "Sexe à vérifier" },
};

/** Verdict de rapprochement de deux boxeurs. */
function Verdict({ level }: { level: Compatibility }) {
  const { tone, label } = verdicts[level];
  return <Pill tone={tone}>{label}</Pill>;
}

export default Verdict;
