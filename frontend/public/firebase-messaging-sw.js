/* Service worker FCM : affiche les notifications reçues quand l'app est fermée ou en arrière-plan. */
importScripts("https://www.gstatic.com/firebasejs/13.3.0/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/13.3.0/firebase-messaging-compat.js");

// Écran ouvert au clic : le chemin `url` envoyé par l'API (voir `notifyClub`), sinon l'écran Notifications.
const targetUrl = (data) => new URL((data && data.url) || "/notifications", self.location.origin).href;

// Fenêtre de l'app déjà ouverte : on la met au premier plan et on y affiche l'écran ; sinon, on ouvre un onglet.
async function openApp(url) {
  const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
  const open = windows.find((w) => new URL(w.url).origin === self.location.origin);
  if (open) {
    await open.focus();
    if ("navigate" in open) return open.navigate(url).catch(() => self.clients.openWindow(url));
    return;
  }
  return self.clients.openWindow(url);
}

// À enregistrer AVANT `firebase.messaging()` : le SDK ajoute son propre écouteur et interrompt la propagation de l'événement
// (`stopImmediatePropagation`) pour les notifications FCM ; un écouteur ajouté après ne serait jamais appelé.
self.addEventListener("notificationclick", (event) => {
  const fcm = event.notification.data && event.notification.data.FCM_MSG;
  if (!fcm) return;
  event.notification.close();
  event.waitUntil(openApp(targetUrl(fcm.data)));
});

// Configuration transmise par l'URL d'enregistrement (voir src/lib/push.ts).
const params = new URL(self.location.href).searchParams;
firebase.initializeApp(Object.fromEntries(params));
// Les messages avec `notification` sont affichés automatiquement par le SDK.
firebase.messaging();
