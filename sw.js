// Армейски билетен радар: кеш + известия (Web Push), включително при затворено приложение.
const CACHE = "radar-v77";
const NEW = "/armeyski-radar/";
const SHELL = ["./", "index.html", "privacy.html", "terms.html", "widgets.html", "scenarios.html", "stadium.html", "armiya-3d.html", "matchday.html", "manifest.webmanifest", "widgets.webmanifest", "icon-192.png", "icon-512.png", "apple-touch-icon.png", "conductor.css", "assets/conductor-v2.png", "widget-feed.json", "season-cards.json", "data.json", "fan-widgets.js", "quiz.html", "quiz-data.js", "games.html","penalty-tifo.webp","radar-interactions.css","radar-interactions.js"
];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const request = e.request;
  const u = new URL(request.url);
  if (request.method !== "GET" || u.origin !== self.location.origin) return;

  // JSON data: serve the last cached copy immediately, then refresh it in the background.
  if (u.pathname.endsWith(".json")) {
    const key = new Request(u.origin + u.pathname, {method: "GET"});
    e.respondWith((async () => {
      const cache = await caches.open(CACHE);
      const cached = await cache.match(key);
      const refresh = fetch(request).then(response => {
        if (response.ok && response.type === "basic") {
          cache.put(key, response.clone()).catch(() => {});
        }
        return response;
      });
      if (cached) {
        e.waitUntil(refresh.then(() => {}).catch(() => {}));
        return cached;
      }
      try { return await refresh; }
      catch (error) { return Response.error(); }
    })());
    return;
  }

  // Images, scripts, styles and fonts are cache-first for repeat visits.
  if (/\.(?:avif|css|gif|ico|jpe?g|js|png|svg|webp|woff2?)$/i.test(u.pathname)) {
    e.respondWith((async () => {
      const cached = await caches.match(request, {ignoreSearch: true});
      if (cached) return cached;
      const response = await fetch(request);
      if (response.ok && response.type === "basic") {
        const copy = response.clone();
        e.waitUntil(caches.open(CACHE).then(cache => cache.put(request, copy)).catch(() => {}));
      }
      return response;
    })());
    return;
  }

  // HTML stays network-first so new site versions appear promptly.
  e.respondWith(fetch(request).then(response => {
    if (response.ok && response.type === "basic") {
      const copy = response.clone();
      e.waitUntil(caches.open(CACHE).then(cache => cache.put(request, copy)).catch(() => {}));
    }
    return response;
  }).catch(() => caches.match(request, {ignoreSearch: true})));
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
