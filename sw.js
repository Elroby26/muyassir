/* مُيَسِّر — offline shell.
   Navigations go to the network first, so an installed app always picks up a new build; the
   cached shell is only the fallback when the network is gone. The optional model files are
   cached the first time they are downloaded, so the app keeps working offline afterwards. */
const CACHE = 'muyassir-shell-v4';
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icon-180.png',
  './icon-192.png',
  './icon-512.png',
  './icon-512-maskable.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          /* only our own old shells are dropped; the model cache (transformers-cache) stays */
          .filter((k) => k.indexOf('muyassir-shell-') === 0 && k !== CACHE)
          .map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

function cacheShell(res) {
  if (!res || !res.ok || res.type !== 'basic') return res;
  const copy = res.clone();
  caches.open(CACHE).then((c) => c.put('./index.html', copy)).catch(() => {});
  return res;
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.mode === 'navigate') {
    /* online first: a fresh build wins, and the copy kept for offline is refreshed */
    event.respondWith(
      fetch(req, { cache: 'no-store' })
        .then((res) => cacheShell(res))
        .catch(() => caches.match('./index.html', { ignoreSearch: true })
          .then((hit) => hit || caches.match('./'))
          .then((hit) => hit || new Response('', { status: 504, statusText: 'offline' })))
    );
    return;
  }

  /* assets and the model files: cache first, so offline keeps working after the first download */
  event.respondWith(
    caches.match(req, { ignoreSearch: true })
      .then((hit) => hit || fetch(req).then((res) => {
        if (res && res.ok && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
        }
        return res;
      }).catch(() => new Response('', { status: 504, statusText: 'offline' })))
  );
});
