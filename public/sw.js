/* Logbook PDF Converter — service worker template.
 *
 * scripts/build-sw.mjs substitutes logbook-pdf-0.3.4-86da8fd with the build's
 * package.json version + git SHA on every prebuild, so deploys
 * automatically invalidate previously-cached shells.
 *
 * Strategy: cache-first for app-shell assets and the SVG icon, network-
 * with-cache-fallback for navigations. */

const CACHE = 'logbook-pdf-0.3.4-86da8fd';
const SHELL = ['/', '/icon.svg', '/manifest.webmanifest', '/pdf-worker-version.txt'];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)));
  // Don't auto-skipWaiting; the page will postMessage('skipWaiting')
  // once the user accepts the 'new version' toast.
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(request, copy));
          return res;
        })
        .catch(() => caches.match(request).then((m) => m || caches.match('/'))),
    );
    return;
  }

  const url = new URL(request.url);
  if (url.origin === self.location.origin) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ||
          fetch(request).then((res) => {
            if (res.ok) {
              const copy = res.clone();
              caches.open(CACHE).then((c) => c.put(request, copy));
            }
            return res;
          }),
      ),
    );
  }
});
