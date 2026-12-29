import { useState, useSyncExternalStore } from "react";
import { useLocation } from "react-router-dom";
import { useSeenOnce } from "../../hooks/useSeenOnce";
import { getInstallState, isIos, isStandalone, promptInstall, subscribeInstall } from "../../lib/install";
import Button from "../atoms/Buttons";
import Modal from "./Modal";
import { t } from "../../i18n";
import { tx } from "../../i18n/rich";

const STORAGE_KEY = "fightclubs:install-prompt-seen";

/** Pas de popup spontanée pendant l'inscription, ni sur la page d'un combattant (qui n'a pas de compte). */
const QUIET_PATHS = ["/onboarding", "/combattant/"];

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
 * Installation de l'app : un bandeau sur toutes les pages tant qu'elle n'est pas installée
 * (sur iPhone et iPad, tant que le guide n'a pas été vu), et une popup proposée
 * d'elle-même une seule fois. Chrome, Edge et Android installent en un clic ; iPhone et iPad ne le permettent pas :
 * on y explique la manipulation.
 */
function InstallPrompt() {
  const { pathname } = useLocation();
  const [seen, markSeen] = useSeenOnce(STORAGE_KEY);
  const state = useSyncExternalStore(subscribeInstall, getInstallState);
  const [requested, setRequested] = useState(false);
  const ios = isIos();

  // Safari ne dit pas si l'app a été installée : sur iPhone et iPad, on retire tout dès que le guide a été vu.
  if (isStandalone() || (ios ? seen : state === "none")) return null;

  const open = requested || (!seen && !QUIET_PATHS.some((path) => pathname.startsWith(path)));
  const close = () => {
    markSeen();
    setRequested(false);
  };
  const install = () => {
    close();
    void promptInstall();
  };

  return (
    <>
      <div
        data-install-bar
        data-no-print
        className="flex h-11 items-center justify-center border-b border-line bg-surface-raised px-4"
      >
        <Button variant="subtle" onClick={() => setRequested(true)}>
          {t("Installer l'application")}
        </Button>
      </div>
      <Modal
        open={open}
        onClose={close}
        title={t("Installer FightClubs")}
        footer={
          state !== "ready" ? (
            <Button variant="secondary" onClick={close}>
              {t("J'ai compris")}
            </Button>
          ) : (
            <>
              <Button variant="subtle" onClick={close}>
                {t("Plus tard")}
              </Button>
              <Button onClick={install}>{t("Installer l'application")}</Button>
            </>
          )
        }
      >
        <p className="m-0 text-body">{t("Ajoute FightClubs à ton appareil pour l'ouvrir d'un geste, comme une application.")}</p>
        {!ios && state === "used" && (
          <p className="mt-4 mb-0 text-body">
            {tx("Ouvre le menu de ton navigateur et choisis <b>« Installer l'application »</b> ou <b>« Ajouter à l'écran d'accueil »</b>.", { b: (c) => <strong>{c}</strong> })}
          </p>
        )}
        {ios && (
          <>
            <ol className="mt-4 mb-0 flex list-decimal flex-col gap-3 pl-5 text-body">
              <li>
                {tx("Touche le bouton <b>Partager</b> {icon} de ton navigateur. S'il n'est pas visible, touche d'abord <b>•••</b>.", { b: (c) => <strong>{c}</strong>, icon: <ShareIcon /> })}
              </li>
              <li>
                {tx("Fais défiler la liste et choisis <b>« Sur l'écran d'accueil »</b>.", { b: (c) => <strong>{c}</strong> })}
              </li>
              <li>
                {tx("Touche <b>« Ajouter »</b>, puis ouvre FightClubs depuis son icône.", { b: (c) => <strong>{c}</strong> })}
              </li>
            </ol>
            <p className="mt-4 mb-0 text-[13px] leading-5 text-ink-muted">
              {t("Tu ne trouves pas « Sur l'écran d'accueil » ? Ouvre cette page dans Safari. L'installation permet aussi de recevoir les notifications.")}
            </p>
          </>
        )}
      </Modal>
    </>
  );
}

export default InstallPrompt;
