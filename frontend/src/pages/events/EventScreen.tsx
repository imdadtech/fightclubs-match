import type { ComponentProps } from "react";
import ClubShell from "../search/ClubShell";

/** Cadre des écrans Événements : logo + lien retour en haut, barre d'action blanche puis onglets sur mobile. */
function EventScreen({ children, ...props }: ComponentProps<typeof ClubShell>) {
  return (
    <ClubShell mobileLogo mobileTopClassName="pt-4" mobileActionsClassName="pb-5" {...props}>
      {children}
    </ClubShell>
  );
}

export default EventScreen;
