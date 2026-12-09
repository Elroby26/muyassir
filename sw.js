/* مُيَسِّر — offline shell (v8).

   What changed from v7 and why:
   - entries.json, index.html, app.js, manifest.json and legal.html are now NETWORK FIRST, with the
     cache only as the offline fallback. In v7 every file except a navigation was cache-first, so a
     correction or a deletion in entries.json never reached anyone who had already visited: the
     audit added an entry, saw 14, then removed it and the app kept answering 14 (audit 06). Content
     has to be able to reach a returning user, and offline still has to work.
   - the model and OCR files stay cache-first: they are large, they never change, and re-downloading
     them would cost the user 85 MB. They are fetched with cache: 'no-store' so the copy lives in our
     cache only: the browser's HTTP cache was keeping a second 85 MB copy of the same model (audit 10).
   - a response is only cached when it is a same-origin 200 that really is the app: a captive portal
     or a proxy error page used to be stored as if it were the interface (audit 25).
*/
const CACHE = 'muyassir-shell-v13';
const MARKER = 'name="app-id" content="muyassir"';
const ASSETS = [
  './',
  './index.html',
  './app.js',
  './legal.html',
  './manifest.json',
  './icon-180.png',
  './icon-192.png',
  './icon-512.png',
  './icon-512-maskable.png'
];
/* content: always ask the network first, so a fix lands on the next visit */
const CONTENT = /(\/|^)(index\.html|app\.js|entries\.json|manifest\.json|legal\.html)$/;
/* big binaries: download once, then serve from the device */
const BINARY = /\.(gz|onnx|wasm|traineddata|mjs)$|\/(models|ocr)\//;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => Promise.all(ASSETS.map((a) => cache.add(a).catch(() => {}))))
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

async function put(key, res) {
  try { const c = await caches.open(CACHE); await c.put(key, res); } catch (e) {}
}

async function networkFirst(req, key, check) {
  try {
    const res = await fetch(req, { cache: 'no-store' });
    if (res && res.ok && res.type === 'basic') {
      if (!check) { put(key, res.clone()); return res; }
      const text = await res.clone().text();
      /* a page that is not ours is never stored as ours */
      if (text.indexOf(MARKER) >= 0) { put(key, res.clone()); return res; }
      const cached = await caches.match(key, { ignoreSearch: true });
      return cached || res;
    }
    const cached = await caches.match(key, { ignoreSearch: true });
    return cached || res;
  } catch (e) {
    const cached = await caches.match(key, { ignoreSearch: true });
    if (cached) return cached;
    return new Response('', { status: 504, statusText: 'offline' });
  }
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.mode === 'navigate') {
    event.respondWith(networkFirst(req, './index.html', true));
    return;
  }

  if (BINARY.test(url.pathname)) {
    event.respondWith(
      caches.match(req, { ignoreSearch: true }).then((hit) => hit || fetch(req, { cache: 'no-store' }).then((res) => {
        if (res && res.ok && res.type === 'basic') put(req, res.clone());
        return res;
      }).catch(() => new Response('', { status: 504, statusText: 'offline' })))
    );
    return;
  }

  if (CONTENT.test(url.pathname)) {
    event.respondWith(networkFirst(req, req, false));
    return;
  }

  /* everything else: cache first, refresh in the background */
  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then((hit) => {
      const net = fetch(req).then((res) => {
        if (res && res.ok && res.type === 'basic') put(req, res.clone());
        return res;
      }).catch(() => null);
      return hit || net || new Response('', { status: 504, statusText: 'offline' });
    })
  );
});
