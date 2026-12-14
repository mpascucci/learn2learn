// Service worker: makes the app work offline. No version number to bump.
// Strategy: network first, cache as the fallback.
//   - Online: every file is fetched fresh (bypassing the HTTP cache) and its cached copy replaced, so new files are
//     picked up as soon as they are published. js/sw-register.js notices the change (a new content hash) and
//     reloads the page when it is safe.
//   - Offline, or the network slower than NETWORK_TIMEOUT: the cached copy is served.
// The files in APP_FILES (js/files.js) are stored at install, so the first offline launch already works.
// Must sit at the app root (its folder is its scope). The dev server answers 404 for it.

importScripts('js/files.js');   // self.APP_FILES

const CACHE = 'learn2learn-v1';   // only change it to drop every old cached file (after renaming or deleting files)
const NETWORK_TIMEOUT = 4000;    // ms: a weak signal should not freeze the app

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => c.addAll(self.APP_FILES.map((f) => new Request(f, { cache: 'reload' }))))   // bypass the HTTP cache
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;   // never cache other sites
  e.respondWith(networkFirst(req));
});

async function networkFirst(req) {
  const cache = await caches.open(CACHE);
  try {
    const res = await fetchFresh(req.url);
    if (res.ok && res.status === 200) cache.put(req, res.clone());   // not 206 partial responses
    return res;
  } catch {
    const cached = await cache.match(req, { ignoreSearch: true });
    if (cached) return cached;
    if (req.mode === 'navigate') {
      const page = await cache.match(new URL('index.html', self.registration.scope));
      if (page) return page;
    }
    return new Response('Offline', { status: 503, statusText: 'Offline' });
  }
}

function fetchFresh(url) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), NETWORK_TIMEOUT);
  return fetch(url, { cache: 'no-cache', signal: ctl.signal }).finally(() => clearTimeout(timer));
}
