/*
 * adnroseus service worker: minimal offline support, no dependencies.
 *
 * Strategy:
 * - Precache: offline.html (self-contained fallback) plus the pixel font and
 *   organism sprites, so the visual identity survives offline reloads.
 * - Navigations: network-first, fall back to offline.html when offline.
 * - Never touch cross-origin responses (the PocketBase API bypasses the SW).
 * - SKIP_WAITING lets "Recargar" in the version banner activate a new SW.
 */

const CACHE_NAME = "adn-shell-v8";
const PRECACHE = [
  "offline.html",
  "favicon.svg",
  "fonts/press-start-2p-latin.woff2",
  "sprites/sanguis-drifter.png",
  "sprites/sanguis-spiker.png",
  "sprites/red-cat.png",
  "sprites/wall-reef.png",
  "sprites/floor-sand.png",
  "sprites/ceiling-water.png",
  "sprites/marine-snow.png",
  "sprites/kelp.png",
  "sprites/anemone.png",
  "sprites/field-log.png",
  "sprites/cat-log.png",
  "sprites/ammo-box.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)));
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  // Only same-origin navigations get the offline fallback; everything else
  // (including the PocketBase API on another origin) goes straight to network.
  const isNavigation =
    request.mode === "navigate" ||
    (request.destination === "document" && new URL(request.url).origin === self.location.origin);
  if (!isNavigation) return;

  event.respondWith(
    (async () => {
      try {
        return await fetch(request);
      } catch {
        const cache = await caches.open(CACHE_NAME);
        return cache.match("offline.html");
      }
    })(),
  );
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});
