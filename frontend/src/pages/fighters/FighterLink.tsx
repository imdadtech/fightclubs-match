import { useState } from "react";
import { useParams } from "react-router-dom";
import { useAsync } from "../../hooks/useAsync";
import { ApiError } from "../../lib/api";
import { getInvite, submitInvite } from "../../lib/fighters";
import FighterFormFlow from "./FighterFormFlow";
import PublicMessage from "./PublicMessage";
import { t } from "../../i18n";

/** Page publique (sans compte) : le combattant remplit sa fiche via le lien envoyé par son club. */
function FighterLink() {
  const { token = "" } = useParams();
  const invite = useAsync(() => getInvite(token), token);
  const [sent, setSent] = useState<{ firstName: string; clubName: string } | null>(null);

  if (sent) {
    return (
      <PublicMessage tone="success" title={t("Merci {name}, ta fiche est envoyée", { name: sent.firstName })}>
        {t("{club} la reçoit et pourra te proposer des combats. Tu peux fermer cette page.", { club: sent.clubName })}
      </PublicMessage>
    );
  }
  if (invite.status === "loading") {
    return (
      <PublicMessage tone="neutral" title={t("Un instant…")}>
        {t("Chargement de ta fiche.")}
      </PublicMessage>
    );
  }
  if (invite.status === "error") {
    const status = invite.error instanceof ApiError ? invite.error.status : 0;
    if (status === 404) {
      return (
        <PublicMessage tone="neutral" title={t("Ce lien n'existe pas")}>
          {t("Vérifie l'adresse, ou demande un nouveau lien à ton club.")}
        </PublicMessage>
      );
    }
    if (status === 410) {
      return (
        <PublicMessage tone="neutral" title={t("Ce lien n'est plus valable")}>
          {t("Il a déjà été utilisé ou il a expiré. Demande un nouveau lien à ton club.")}
        </PublicMessage>
      );
    }
    return (
      <PublicMessage tone="neutral" title={t("Impossible de charger la page")}>
        {t("Réessaie dans un instant.")}
      </PublicMessage>
    );
  }

  return (
    <FighterFormFlow
      variant="link"
      clubName={invite.data.clubName}
      onSubmit={async (input) => setSent(await submitInvite(token, input))}
    />
  );
}

export default FighterLink;
