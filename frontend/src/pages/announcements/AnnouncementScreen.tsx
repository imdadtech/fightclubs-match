import type { ComponentProps } from "react";
import ClubShell from "../search/ClubShell";

/** Cadre des écrans Annonces : logo + lien retour en haut, barre d'action blanche (padding bas 20 px) puis onglets sur mobile. */
function AnnouncementScreen({ children, ...props }: ComponentProps<typeof ClubShell>) {
  return (
    <ClubShell mobileLogo mobileTopClassName="pt-4" mobileActionsClassName="pb-5" {...props}>
      {children}
    </ClubShell>
  );
}

export default AnnouncementScreen;
