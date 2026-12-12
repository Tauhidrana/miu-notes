/*
 * MIU Notes service worker.
 *
 * The strategy is deliberately conservative, because a student on a slow
 * mobile connection must never be shown a stale note:
 *
 *   - Navigations use network-first. If the network is unavailable the
 *     cached page is served, so a page the student has already opened still
 *     opens offline.
 *   - Static assets (the logo, the icons, the font files, the chunks) use
 *     cache-first, because those files are versioned and never change under
 *     the same URL.
 *   - API and Storage requests are never cached. A note list must always be
 *     the real list.
 */

const CACHE_VERSION = "miu-v1";
const STATIC_CACHE = `${CACHE_VERSION}-static`;
const PAGE_CACHE = `${CACHE_VERSION}-pages`;

const STATIC_PATTERNS = [
  "/brand/",
  "/_next/static/",
  "/_next/image",
  "/manifest.webmanifest",
  "/icon.png",
];

/** The pages a student is most likely to reopen without a connection. */
const OFFLINE_PAGES = ["/", "/departments", "/recent", "/search"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(PAGE_CACHE)
      .then((cache) => cache.addAll(OFFLINE_PAGES))
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => !key.startsWith(CACHE_VERSION))
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

function isStaticAsset(url) {
  return STATIC_PATTERNS.some((pattern) => url.pathname.startsWith(pattern));
}

self.addEventListener("fetch", (event) => {
  const { request } = event;

  // Only GET requests are cached. A POST to a server action must always go
  // to the network.
  if (request.method !== "GET") return;

  const url = new URL(request.url);

  // Cross-origin requests — including Supabase Storage — are left alone.
  if (url.origin !== self.location.origin) return;

  // API routes and the Storage CDN are never cached.
  if (url.pathname.startsWith("/api/")) return;

  if (isStaticAsset(url)) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ||
          fetch(request).then((response) => {
            if (response.ok) {
              const copy = response.clone();
              caches.open(STATIC_CACHE).then((cache) => cache.put(request, copy));
            }
            return response;
          }),
      ),
    );
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(PAGE_CACHE).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(async () => {
          const cached = await caches.match(request);
          if (cached) return cached;

          // Fall back to the home page, which is always cached.
          const fallback = await caches.match("/");
          if (fallback) return fallback;

          return new Response(
            "<!doctype html><meta charset=utf-8><title>Offline</title>" +
              '<body style="font-family:system-ui;padding:2rem;text-align:center">' +
              "<h1>You are offline</h1>" +
              "<p>Reconnect to load this page.</p></body>",
            { headers: { "Content-Type": "text/html; charset=utf-8" } },
          );
        }),
    );
  }
});
