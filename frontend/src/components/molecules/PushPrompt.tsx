import { useEffect, useState } from "react";
import { enablePush, pushSupport } from "../../lib/push";
import type { PushSupport } from "../../lib/push";
import Button from "../atoms/Buttons";
import StateMessage from "./StateMessage";

/** iPhone/iPad hors app installée : Safari et Chrome n'y exposent pas les notifications push. */
const needsInstall =
  /iPad|iPhone|iPod/.test(navigator.userAgent) &&
  !(navigator as Navigator & { standalone?: boolean }).standalone &&
  !window.matchMedia("(display-mode: standalone)").matches;

/**
 * Invite à activer les notifications push. Si l'autorisation est déjà donnée, le jeton est simplement
 * ré-enregistré (il change d'un appareil ou d'un compte à l'autre). Invisible si le push n'est pas disponible.
 */
function PushPrompt() {
  const [state, setState] = useState<PushSupport | "error">("unsupported");

  useEffect(() => {
    let current = true;
    void pushSupport().then(async (support) => {
      const next: PushSupport | "error" =
        support === "granted" ? await enablePush().catch(() => "error" as const) : support;
      if (current) setState(next);
    });
    return () => {
      current = false;
    };
  }, []);

  const activate = () => enablePush().then(setState, () => setState("error"));

  if (state === "unsupported" && needsInstall)
    return (
      <StateMessage>
        Pour recevoir les notifications sur iPhone, ajoute l'app à ton écran d'accueil (Partager, puis « Sur l'écran
        d'accueil »), puis ouvre-la depuis l'icône.
      </StateMessage>
    );
  if (state === "default")
    return (
      <div className="flex flex-wrap items-center gap-3">
        <p className="text-[14px]">Reçois une alerte dès qu'un club te propose un combat.</p>
        <Button variant="secondary" onClick={() => void activate()}>
          Activer les notifications
        </Button>
      </div>
    );
  if (state === "denied")
    return <StateMessage>Les notifications sont bloquées : autorise-les dans les réglages de ton navigateur.</StateMessage>;
  if (state === "error") return <StateMessage alert>Impossible d'activer les notifications. Réessaie plus tard.</StateMessage>;
  return null;
}

export default PushPrompt;
