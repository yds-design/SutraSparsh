/* SutraSparsh Service Worker Notification & Push Handler (imported by Workbox SW) */

self.addEventListener("push", (event) => {
  let payload = {};
  if (event.data) {
    try {
      payload = event.data.json();
    } catch (_e) {
      payload = { body: event.data.text() };
    }
  }

  const title = payload.title || "SutraSparsh • ब्रह्म मुहूर्त";
  const body =
    payload.body ||
    "Dawn stillness awaits. Begin your daily Sanskrit shloka practice.";
  const tag = payload.tag || "sutrasparsh-brahma-muhurta";
  const targetUrl = payload.url || "/?tab=today&alarm=1";

  const options = {
    body,
    icon: payload.icon || "/assets/icon.png",
    badge: payload.badge || "/assets/favicon.png",
    tag,
    renotify: true,
    requireInteraction: true,
    vibrate: [200, 120, 200],
    data: {
      url: targetUrl,
      verseId: payload.verseId || null,
      snoozeMinutes: payload.snoozeMinutes || 10,
      reason: payload.reason || "push",
    },
    actions: [
      { action: "open", title: "Open Shloka" },
      {
        action: "snooze",
        title: `Snooze ${payload.snoozeMinutes || 10}m`,
      },
    ],
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", (event) => {
  const action = event.action || "open";
  const data = (event.notification && event.notification.data) || {};
  const targetUrl = data.url || "/?tab=today&alarm=1";
  const snoozeMinutes = Number(data.snoozeMinutes) || 10;

  event.notification.close();

  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((clientList) => {
        if (action === "snooze") {
          for (const client of clientList) {
            client.postMessage({
              type: "SNOOZE_BRAHMA_MUHURTA",
              snoozeMinutes,
            });
          }
          // If no tab is open, open the app with snooze query param
          if (clientList.length === 0 && self.clients.openWindow) {
            return self.clients.openWindow(`/?tab=today&snooze=${snoozeMinutes}`);
          }
          return undefined;
        }

        for (const client of clientList) {
          if ("focus" in client) {
            client.postMessage({
              type: "OPEN_BRAHMA_MUHURTA",
              verseId: data.verseId || null,
            });
            return client.focus();
          }
        }
        if (self.clients.openWindow) {
          return self.clients.openWindow(targetUrl);
        }
        return undefined;
      })
  );
});

self.addEventListener("message", (event) => {
  const msg = event.data;
  if (!msg || typeof msg !== "object") return;

  if (msg.type === "SHOW_ALARM_NOTIFICATION") {
    const title = msg.title || "SutraSparsh • ब्रह्म मुहूर्त";
    const snoozeMinutes = Number(msg.snoozeMinutes) || 10;
    const options = {
      body:
        msg.body ||
        "Sacred dawn window has begun. Take a quiet 5-minute shloka pause.",
      icon: "/assets/icon.png",
      badge: "/assets/favicon.png",
      tag: msg.tag || "sutrasparsh-brahma-muhurta",
      renotify: true,
      requireInteraction: true,
      vibrate: [180, 120, 180],
      data: {
        url: msg.url || "/?tab=today&alarm=1",
        verseId: msg.verseId || null,
        snoozeMinutes,
        reason: msg.reason || "local-alarm",
      },
      actions: [
        { action: "open", title: "Open Shloka" },
        { action: "snooze", title: `Snooze ${snoozeMinutes}m` },
      ],
    };

    event.waitUntil(self.registration.showNotification(title, options));
  }
});
