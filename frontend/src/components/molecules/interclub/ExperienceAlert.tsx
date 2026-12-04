import Pill from "../../atoms/Pill";

/** Alerte affichée à côté du verdict quand un débutant rencontre un boxeur expérimenté. */
function ExperienceAlert() {
  return (
    <span title="Débutant (5 combats ou moins) face à un boxeur expérimenté (15 combats ou plus)">
      <Pill tone="tape">⚠ Écart d'expérience</Pill>
    </span>
  );
}

export default ExperienceAlert;
