/* TilawaSpace service worker: web push notifications (Firebase Cloud Messaging). */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

function readPayload(event) {
  try {
    const json = event.data ? event.data.json() : {};
    // FCM web: { data: {...}, notification?: {...}, fcmMessageId }
    const d = json.data || {};
    const n = json.notification || {};
    return {
      title: d.title || n.title || "TilawaSpace",
      body: d.body || n.body || "",
      link: d.link || (json.fcmOptions && json.fcmOptions.link) || "/",
      image: d.image || n.image,
      tag: d.tag,
      data: d,
    };
  } catch (e) {
    return { title: "TilawaSpace", body: event.data ? event.data.text() : "", link: "/", data: {} };
  }
}

/** Only links on this site may be opened from a notification. */
function safeUrl(link) {
  try {
    const url = new URL(link || "/", self.location.origin);
    return url.origin === self.location.origin ? url.href : self.location.origin + "/";
  } catch (e) {
    return self.location.origin + "/";
  }
}

self.addEventListener("push", (event) => {
  const p = readPayload(event);
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clients) => {
      // Let open tabs refresh their counters.
      clients.forEach((c) => c.postMessage({ type: "tilawa:push", payload: p }));
      const focused = clients.some((c) => c.focused && c.visibilityState === "visible");
      // The visible tab shows its own in-page toast instead.
      if (focused) return;
      return self.registration.showNotification(p.title, {
        body: p.body,
        icon: "/icons/icon-192.png",
        image: p.image,
        tag: p.tag,
        renotify: !!p.tag,
        dir: "auto",
        data: { url: safeUrl(p.link) },
      });
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || self.location.origin + "/";
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clients) => {
      const same = clients.find((c) => new URL(c.url).origin === self.location.origin);
      if (same) {
        return same.focus().then((c) => (c && "navigate" in c ? c.navigate(url) : undefined));
      }
      return self.clients.openWindow(url);
    }),
  );
});
