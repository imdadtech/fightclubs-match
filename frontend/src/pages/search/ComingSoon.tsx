import PageHeader from "../../components/molecules/PageHeader";
import StateMessage from "../../components/molecules/StateMessage";
import ClubShell from "./ClubShell";
import { t } from "../../i18n";

/** Écrans de la navigation pas encore construits (Annonces, Profil). */
function ComingSoon({ title }: { title: string }) {
  return (
    <ClubShell>
      <PageHeader title={title} />
      <StateMessage>{t("Cet écran arrive bientôt.")}</StateMessage>
    </ClubShell>
  );
}

export default ComingSoon;
