// Армейски билетен радар: кеш + известия (Web Push), включително при затворено приложение.
const CACHE = "radar-v20";
const NEW = "/armeyski-radar/";
const SHELL = ["./", "index.html", "widgets.html", "stadium.html", "matchday.html", "manifest.webmanifest", "icon-192.png", "icon-512.png", "apple-touch-icon.png", "conductor.css", "assets/conductor-v2.png", "widget-feed.json", "fan-widgets.js", "quiz.html", "quiz-data.js"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  if (e.request.mode === "navigate" && !location.pathname.startsWith(NEW)) {  // старият адрес → новия
    e.respondWith(fetch(e.request).then(r => r.status === 404 ? Response.redirect(NEW, 302) : r).catch(() => Response.redirect(NEW, 302)));
    return;
  }
  e.respondWith(fetch(e.request).then(r => { const c = r.clone(); caches.open(CACHE).then(x => x.put(e.request, c)); return r; }).catch(() => caches.match(e.request, {ignoreSearch: true})));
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
