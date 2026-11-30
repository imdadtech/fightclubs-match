/* Service worker FCM : affiche les notifications reçues quand l'app est fermée ou en arrière-plan. */
importScripts("https://www.gstatic.com/firebasejs/13.3.0/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/13.3.0/firebase-messaging-compat.js");

// Configuration transmise par l'URL d'enregistrement (voir src/lib/push.ts).
const params = new URL(self.location.href).searchParams;
firebase.initializeApp(Object.fromEntries(params));
// Les messages avec `notification` sont affichés automatiquement par le SDK.
firebase.messaging();

// Réponse reçue à une de mes annonces : ouvre l'annonce ; sinon, l'écran Notifications.
const targetUrl = (data) =>
  data && data.type === "announcement_response" && data.announcementId ? `/annonces/${data.announcementId}` : "/notifications";

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const fcm = event.notification.data && event.notification.data.FCM_MSG;
  event.waitUntil(self.clients.openWindow(targetUrl(fcm && fcm.data)));
});
