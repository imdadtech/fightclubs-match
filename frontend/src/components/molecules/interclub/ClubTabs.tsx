import Chip from "../../atoms/Chip";
import { shortClubName } from "../../../lib/interclub";
import type { InterclubClub } from "../../../lib/interclub";
import { t } from "../../../i18n";

interface ClubTabsProps {
  clubs: InterclubClub[];
  activeId: string;
  onChange: (id: string) => void;
}

/** Un onglet par club participant (organisateur en premier) ; le compteur reflète le nombre de boxeurs. */
function ClubTabs({ clubs, activeId, onChange }: ClubTabsProps) {
  return (
    <div role="group" aria-label={t("Clubs de l'interclub")} className="flex gap-1.5 min-[900px]:flex-wrap min-[900px]:gap-2">
      {clubs.map((club) => (
        <Chip key={club.id} variant="tab" active={club.id === activeId} onClick={() => onChange(club.id)}>
          <span className="min-[900px]:hidden">{`${shortClubName(club.name)} · ${club.boxerCount}`}</span>
          <span className="hidden min-[900px]:inline">{`${club.name} · ${club.boxerCount}`}</span>
        </Chip>
      ))}
    </div>
  );
}

export default ClubTabs;
