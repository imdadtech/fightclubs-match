/* Service worker FCM : affiche les notifications reçues quand l'app est fermée ou en arrière-plan. */
importScripts("https://www.gstatic.com/firebasejs/13.3.0/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/13.3.0/firebase-messaging-compat.js");

// Configuration transmise par l'URL d'enregistrement (voir src/lib/push.ts).
const params = new URL(self.location.href).searchParams;
firebase.initializeApp(Object.fromEntries(params));
// Les messages avec `notification` sont affichés automatiquement par le SDK.
firebase.messaging();

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(self.clients.openWindow("/notifications"));
});
