import Pill from "../../atoms/Pill";
import { t } from "../../../i18n";

/** Alerte affichée à côté du verdict quand un débutant rencontre un boxeur expérimenté. */
function ExperienceAlert() {
  return (
    <span title={t("Débutant (5 combats ou moins) face à un boxeur expérimenté (15 combats ou plus)")}>
      <Pill tone="tape">{t("⚠ Écart d'expérience")}</Pill>
    </span>
  );
}

export default ExperienceAlert;
