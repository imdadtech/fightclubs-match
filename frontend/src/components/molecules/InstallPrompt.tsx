import { useSyncExternalStore } from "react";
import { useLocation } from "react-router-dom";
import { useSeenOnce } from "../../hooks/useSeenOnce";
import { getInstallPrompt, isIos, isStandalone, promptInstall, subscribeInstallPrompt } from "../../lib/install";
import Button from "../atoms/Buttons";
import Modal from "./Modal";

const STORAGE_KEY = "fightclubs:install-prompt-seen";

/** Pas d'interruption pendant l'inscription, ni sur la page d'un combattant (qui n'a pas de compte). */
const HIDDEN_PATHS = ["/onboarding", "/combattant/"];

const ShareIcon = () => (
  <svg
    aria-hidden="true"
    viewBox="0 0 24 24"
    className="inline-block size-5 align-text-bottom"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M12 15V3m0 0L8 7m4-4 4 4M8 11H5v10h14V11h-3" />
  </svg>
);

/**
 * Popup d'installation de l'app, proposée une seule fois. Chrome, Edge et Android installent en un clic ;
 * iPhone et iPad ne le permettent pas : on y explique la manipulation.
 */
function InstallPrompt() {
  const { pathname } = useLocation();
  const [seen, markSeen] = useSeenOnce(STORAGE_KEY);
  const installable = useSyncExternalStore(subscribeInstallPrompt, getInstallPrompt) !== null;
  const ios = isIos();

  if (seen || isStandalone() || (!ios && !installable)) return null;
  if (HIDDEN_PATHS.some((path) => pathname.startsWith(path))) return null;

  const install = () => {
    markSeen();
    void promptInstall();
  };

  return (
    <Modal
      open
      onClose={markSeen}
      title="Installer FightClubs"
      footer={
        ios ? (
          <Button variant="secondary" onClick={markSeen}>
            J'ai compris
          </Button>
        ) : (
          <>
            <Button variant="subtle" onClick={markSeen}>
              Plus tard
            </Button>
            <Button onClick={install}>Installer l'application</Button>
          </>
        )
      }
    >
      <p className="m-0 text-body">Ajoute FightClubs à ton appareil pour l'ouvrir d'un geste, comme une application.</p>
      {ios && (
        <>
          <ol className="mt-4 mb-0 flex list-decimal flex-col gap-3 pl-5 text-body">
            <li>
              Touche le bouton <strong>Partager</strong> <ShareIcon /> de ton navigateur. S'il n'est pas visible, touche
              d'abord <strong>•••</strong>.
            </li>
            <li>
              Fais défiler la liste et choisis <strong>« Sur l'écran d'accueil »</strong>.
            </li>
            <li>
              Touche <strong>« Ajouter »</strong>, puis ouvre FightClubs depuis son icône.
            </li>
          </ol>
          <p className="mt-4 mb-0 text-[13px] leading-5 text-ink-muted">
            Tu ne trouves pas « Sur l'écran d'accueil » ? Ouvre cette page dans Safari. L'installation permet aussi de
            recevoir les notifications.
          </p>
        </>
      )}
    </Modal>
  );
}

export default InstallPrompt;
