// Армейски билетен радар: кеш + известия (Web Push), включително при затворено приложение.
const CACHE = "radar-v54";
const NEW = "/armeyski-radar/";
const SHELL = ["./","privacy.html","terms.html","fonts/sofia.css", "index.html", "stadium.html", "matchday.html", "manifest.webmanifest", "data.json", "icon-192.png", "icon-512.png", "apple-touch-icon.png", "conductor.css", "assets/conductor-v2.png", "widget-feed.json", "fan-widgets.js", "quiz.html", "quiz-data.js", "quiz-series-2027.js", "news.html", "games.html", "site-nav.css", "site-nav.js", "radar-interactions.js", "stadium-gallery.css", "stadium-gallery.js", "news-feed.json"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(path => new Request(new URL(path, self.location.href), {cache: "reload"})))).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith("radar-v") && n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const request = e.request;
  const u = new URL(request.url);
  if (request.method !== "GET" || u.origin !== location.origin) return;
  if (request.mode === "navigate" && !location.pathname.startsWith(NEW)) {
    e.respondWith(fetch(request).then(r => r.status === 404 ? Response.redirect(NEW, 302) : r).catch(() => Response.redirect(NEW, 302)));
    return;
  }
  const cacheKey = new Request(u.origin + u.pathname, { method: "GET" });
  const isData = u.pathname.endsWith("/data.json") || u.pathname.endsWith("/widget-feed.json") || u.pathname.endsWith("/news-feed.json");
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    if (isData) {
      try {
        const response = await fetch(request);
        if (response.ok) await cache.put(cacheKey, response.clone());
        return response;
      } catch (error) {
        const cached = await cache.match(cacheKey);
        if (cached) return cached;
        throw error;
      }
    }
    const refreshable = /\.(?:css|js|html)$/.test(u.pathname) || u.pathname.endsWith("/");
    if (refreshable) {
      try {
        // Revalidate HTML, CSS and scripts even when a phone has a fresh HTTP cache entry.
        const response = await fetch(request, {cache: "no-cache"});
        if (!response.ok && response.status >= 500) {
          const fallback = await cache.match(cacheKey);
          if (fallback) return fallback;
        }
        if (response.ok) await cache.put(cacheKey, response.clone());
        return response;
      } catch (error) {
        const cached = await cache.match(request, { ignoreSearch: true });
        if (cached) return cached;
        throw error;
      }
    }
    const cached = await cache.match(request, { ignoreSearch: true });
    if (cached) return cached;
    const response = await fetch(request);
    if (response.ok) await cache.put(cacheKey, response.clone());
    return response;
  })());
});
self.addEventListener("push", e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (x) { d = {body: e.data && e.data.text()}; }
  e.waitUntil(self.registration.showNotification(d.title || "Армейски билетен радар", {
    body: d.body || "Ново от tickets.cska.bg", icon: "icon-192.png", badge: "icon-192.png",
    tag: "radar-" + Date.now(), vibrate: [200, 100, 200, 100, 300], data: {url: d.url || "./"}
  }));
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || NEW;
  e.waitUntil(self.clients.openWindow(url));
});
