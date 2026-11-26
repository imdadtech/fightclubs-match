import type { ComponentProps } from "react";
import ClubShell from "../search/ClubShell";

/** Cadre des écrans Interclub : logo + lien retour en haut, barre d'action blanche puis onglets en bas sur mobile. */
function InterclubScreen({ children, ...props }: ComponentProps<typeof ClubShell>) {
  return (
    <ClubShell mobileLogo mobileTopClassName="pt-4" {...props}>
      {children}
    </ClubShell>
  );
}

export default InterclubScreen;
