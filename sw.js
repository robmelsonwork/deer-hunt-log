/* Hunt Log by Tradition Bound Outdoors. Copyright (c) 2026 Tradition Bound Outdoors. All rights reserved. See LICENSE. */
/* Hunt Log service worker: lets the app open with no signal.
   Bump VERSION with every release so phones pick up the new files. */
const VERSION = "4.2";
const CACHE = "hunt-log-" + VERSION;
const SHELL = ["./", "index.html", "manifest.webmanifest", "icons/tb-192.png", "icons/tb-512.png", "icons/tb-maskable-512.png", "icons/tb-apple-touch.png", "icons/logo.png", "icons/huntlog.svg", "fonts/alfa-slab-one-latin-400.woff2"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: "reload" })))));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith("hunt-log-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("message", e => { if (e.data === "skip") self.skipWaiting(); });

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  /* Live weather and ZIP lookups: always from the network (the app shows the last reading when offline). */
  if (url.hostname.endsWith("open-meteo.com")) return;
  /* Fonts: cache after first use. */
  if (url.hostname.endsWith("fonts.googleapis.com") || url.hostname.endsWith("fonts.gstatic.com")) {
    e.respondWith(caches.open(CACHE).then(async c => {
      const hit = await c.match(req);
      if (hit) return hit;
      try { const r = await fetch(req); c.put(req, r.clone()); return r; } catch (err) { return new Response("", { status: 504 }); }
    }));
    return;
  }
  if (url.origin !== location.origin) return;
  /* App files: from the cache straight away (works with no signal); updates arrive through a new VERSION. */
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(hit => hit || fetch(req).catch(() => req.mode === "navigate" ? caches.match("index.html") : new Response("", { status: 504 }))));
});
