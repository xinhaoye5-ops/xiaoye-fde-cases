const CACHE_NAME = 'xiaoye-fde-6d332e09';
const IMMUTABLE_RE = /\/(assets\/(t|f|js|css)\/|demos\/[^/]+\/img\/)/;

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE_NAME).then((c) => c.addAll(['./', './assets/js/app_5be4dfc1.js'])).catch(() => {}).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => /^xiaoye-fde-[a-f0-9]{8}$/.test(k) && k !== CACHE_NAME).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || req.headers.has('range')) return;
  const url = new URL(req.url);
  if (!url.href.startsWith(self.registration.scope) || url.pathname.endsWith('.mp4')) return;

  if (IMMUTABLE_RE.test(url.pathname)) {
    e.respondWith(
      caches.match(req).then((hit) => hit || fetch(req).then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(req, copy));
        }
        return res;
      }))
    );
    return;
  }

  if (req.mode === 'navigate' || (req.headers.get('accept') || '').includes('text/html')) {
    e.respondWith(
      new Promise((resolve) => {
        let settled = false;
        const timer = setTimeout(() => {
          caches.match(req).then((hit) => {
            if (!settled && hit) { settled = true; resolve(hit); }
          });
        }, 1800);
        fetch(req).then((res) => {
          clearTimeout(timer);
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(req, copy));
          }
          if (!settled) { settled = true; resolve(res); }
        }).catch(() => {
          clearTimeout(timer);
          caches.match(req).then((hit) => {
            if (!settled) { settled = true; resolve(hit || caches.match('./')); }
          });
        });
      })
    );
  }
});
