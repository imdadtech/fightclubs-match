import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import Button from "../../components/atoms/Buttons";
import BackLink from "../../components/molecules/BackLink";
import PageHeader from "../../components/molecules/PageHeader";
import StateMessage from "../../components/molecules/StateMessage";
import { useAsync } from "../../hooks/useAsync";
import { ApiError } from "../../lib/api";
import {
  confirmCheckout,
  formatCredits,
  formatPrice,
  getCredits,
  startCheckout,
} from "../../lib/credits";
import ClubShell from "../search/ClubShell";
import { t } from "../../i18n";

function Pricing() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const info = useAsync(getCredits, "credits");
  const [busy, setBusy] = useState<string>();
  const [message, setMessage] = useState<{ text: string; alert?: boolean }>();
  const confirmed = useRef(false);

  // Retour de Stripe : le serveur vérifie le paiement auprès de Stripe puis crédite le club.
  const sessionId = params.get("session_id");
  const canceled = params.get("canceled");
  useEffect(() => {
    if (canceled)
      setMessage({ text: t("Paiement annulé. Aucun crédit n'a été ajouté.") });
    if (!sessionId || confirmed.current) return;
    confirmed.current = true;
    confirmCheckout(sessionId).then(
      // Paiement accepté : retour sur « Crédits », où un toast le confirme.
      ({ added }) => navigate("/credits", { replace: true, state: { paid: { added } } }),
      () =>
        setMessage({
          text: t("Le paiement n'a pas pu être vérifié. Si tu as été débité, les crédits arriveront dans quelques instants."),
          alert: true,
        }),
    );
    setParams({}, { replace: true });
    // Une seule vérification par retour de Stripe.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionId, canceled]);

  const buy = async (packId: string) => {
    setBusy(packId);
    setMessage(undefined);
    try {
      window.location.assign((await startCheckout(packId)).url);
    } catch (err) {
      setMessage({
        text:
          err instanceof ApiError && err.code === "payments_unavailable"
            ? t("Le paiement n'est pas disponible pour le moment.")
            : t("Impossible de lancer le paiement. Réessaie dans un instant."),
        alert: true,
      });
      setBusy(undefined);
    }
  };

  return (
    <ClubShell compactTop>
      <BackLink to="/credits">{t("Crédits")}</BackLink>
      <PageHeader
        title={t("Acheter des crédits")}
        subtitle={t("Un crédit débloque la fiche détaillée d'un adversaire, une seule fois.")}
      />
      {message && (
        <StateMessage alert={message.alert}>{message.text}</StateMessage>
      )}
      {info.status === "loading" && <StateMessage>{t("Chargement…")}</StateMessage>}
      {info.status === "error" && (
        <StateMessage alert>
          {t("Impossible de charger tes crédits. Recharge la page.")}
        </StateMessage>
      )}
      {info.status === "done" && (
        <>
          <div className="flex flex-col gap-3.5 min-[900px]:grid min-[900px]:grid-cols-3 min-[900px]:gap-5">
            {info.data.packs.map((pack) => (
              <article
                key={pack.id}
                className="flex flex-col gap-2 rounded-lg border border-line bg-surface-raised p-4 min-[900px]:p-5"
              >
                <div className="font-display text-[22px] leading-6 font-black">
                  {formatCredits(pack.credits)}
                </div>
                <div className="text-[14px] text-ink-muted">
                  {formatPrice(pack.priceCents)} ·{" "}
                  {t("{price} le crédit", { price: formatPrice(Math.round(pack.priceCents / pack.credits)) })}
                </div>
                <div>
                  <Button
                    variant="secondary"
                    size="sm"
                    flat
                    disabled={busy !== undefined}
                    onClick={() => buy(pack.id)}
                  >
                    {t("Acheter")}
                  </Button>
                </div>
              </article>
            ))}
          </div>
        </>
      )}
    </ClubShell>
  );
}

export default Pricing;
