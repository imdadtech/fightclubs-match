/** Installation de l'app (PWA) sur l'appareil. */

/** Événement de Chrome, Edge et Android, absent des types DOM. */
export interface InstallPromptEvent extends Event {
  prompt: () => Promise<unknown>;
}

/** iPhone ou iPad ; un iPad récent se présente comme un Mac, mais avec un écran tactile. */
export const isIos = () =>
  /iPad|iPhone|iPod/.test(navigator.userAgent) ||
  (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

/** L'app est ouverte depuis son icône, donc déjà installée. */
export const isStandalone = () =>
  (navigator as Navigator & { standalone?: boolean }).standalone === true ||
  window.matchMedia?.("(display-mode: standalone)").matches === true;

/**
 * `ready` : la fenêtre du navigateur peut s'ouvrir ; `used` : elle a déjà servi sans que l'app soit installée ;
 * `none` : le navigateur ne propose rien (app déjà installée, ou iPhone).
 */
export type InstallState = "none" | "ready" | "used";

let deferred: InstallPromptEvent | null = null;
let state: InstallState = "none";
const listeners = new Set<() => void>();

const update = (next: InstallState, event: InstallPromptEvent | null = null) => {
  state = next;
  deferred = event;
  listeners.forEach((listener) => listener());
};

// Écouté dès le chargement du module : le navigateur peut émettre l'événement avant le premier rendu.
window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  update("ready", event as InstallPromptEvent);
});
window.addEventListener("appinstalled", () => update("none"));

export const getInstallState = () => state;

export function subscribeInstall(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Ouvre la fenêtre d'installation du navigateur ; l'événement ne sert qu'une fois. */
export async function promptInstall() {
  const event = deferred;
  if (!event) return;
  update("used");
  await event.prompt();
}
