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

let deferred: InstallPromptEvent | null = null;
const listeners = new Set<() => void>();

const setDeferred = (event: InstallPromptEvent | null) => {
  deferred = event;
  listeners.forEach((listener) => listener());
};

// Écouté dès le chargement du module : le navigateur peut émettre l'événement avant le premier rendu.
window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  setDeferred(event as InstallPromptEvent);
});
window.addEventListener("appinstalled", () => setDeferred(null));

export const getInstallPrompt = () => deferred;

export function subscribeInstallPrompt(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Ouvre la fenêtre d'installation du navigateur ; l'événement ne sert qu'une fois. */
export async function promptInstall() {
  const event = deferred;
  if (!event) return;
  setDeferred(null);
  await event.prompt();
}
