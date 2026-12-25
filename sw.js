// Армейски билетен радар: кеш + известия (Web Push), включително при затворено приложение.
const CACHE = "radar-v67";
const NEW = "/armeyski-radar/";
const SHELL = ["./", "index.html", "privacy.html", "terms.html", "widgets.html", "scenarios.html", "stadium.html", "matchday.html", "manifest.webmanifest", "widgets.webmanifest", "icon-192.png", "icon-512.png", "apple-touch-icon.png", "conductor.css", "assets/conductor-v2.png", "widget-feed.json", "season-cards.json", "data.json", "fan-widgets.js", "quiz.html", "quiz-data.js", "games.html"  ,"penalty-tifo.webp"
];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok && r.type === "basic") {
      const copy = r.clone();
      e.waitUntil(caches.open(CACHE).then(cache => cache.put(e.request, copy)).catch(() => {}));
    }
    return r;
  }).catch(() => caches.match(e.request, {ignoreSearch: true})));
});
self.addEventListener("push", e => {
  let d = {}; let raw = ""; try { raw = e.data ? e.data.text() : ""; } catch (x) {} try { d = raw ? JSON.parse(raw) : {}; } catch (x) { d = {body: raw}; }
  e.waitUntil(self.registration.showNotification(d.title || "Армейски билетен радар", {
    body: d.body || "Ново от tickets.cska.bg", icon: "icon-192.png", badge: "icon-192.png",
    tag: "radar-" + Date.now(), vibrate: [200, 100, 200, 100, 300], data: {url: d.url || "./"}
  }));
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const raw = (e.notification.data && e.notification.data.url) || NEW;
  let url = NEW;
  try {
    const target = new URL(raw, self.location.origin);
    if (target.origin === self.location.origin) url = target.href;
  } catch (x) {}
  e.waitUntil(self.clients.openWindow(url));
});
