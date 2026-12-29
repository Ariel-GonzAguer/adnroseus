/*
 * ADN service worker: minimal offline support, no dependencies.
 *
 * Strategy:
 * - Precache: offline.html (self-contained fallback page).
 * - Navigations: network-first, fall back to offline.html when offline.
 * - Never touch cross-origin responses (the PocketBase API bypasses the SW).
 * - SKIP_WAITING lets "Recargar" in the version banner activate a new SW.
 */

const CACHE_NAME = "adn-shell-v1";
const OFFLINE_URL = "offline.html";

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.add(OFFLINE_URL))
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
        return cache.match(OFFLINE_URL);
      }
    })(),
  );
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});
