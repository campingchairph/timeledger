// Offline-first service worker: precache the app shell, then serve from cache and
// refresh in the background (stale-while-revalidate). Bump VERSION on each release
// (and APP_VERSION in js/version.js).
const VERSION = 'tl-v8';
const FONT_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com'];
const SHELL = [
  './', 'index.html', 'css/app.css', 'manifest.webmanifest', 'icon.svg', 'icon-192.png',
  'js/app.js', 'js/store.js', 'js/db.js', 'js/seed.js', 'js/calc.js', 'js/tz.js', 'js/ui.js', 'js/actions.js',
  'js/metrics.js', 'js/fx.js', 'js/report-render.js', 'js/version.js',
  ...['dashboard', 'journal', 'tasks', 'timer', 'evidence', 'approvals', 'salary', 'reports', 'invoices', 'calculator', 'employers', 'settings'].map(v => `js/views/${v}.js`),
];

// Always bypass the browser's HTTP cache (GitHub Pages sets max-age=600), otherwise a new
// release can be assembled from a mix of old and new files.
const fresh = req => fetch(req, { cache: 'no-cache' });

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION)
    .then(c => Promise.all(SHELL.map(u => fresh(u).then(res => { if (!res.ok) throw new Error(u); return c.put(u, res); }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (FONT_HOSTS.includes(url.hostname)) { // fonts: cache-first so the app keeps its type offline
    e.respondWith(caches.open(VERSION).then(async cache => (await cache.match(e.request)) ||
      fetch(e.request).then(res => { if (res.ok || res.type === 'opaque') cache.put(e.request, res.clone()); return res; })));
    return;
  }
  if (url.origin !== location.origin) return; // FX APIs etc. go straight to network
  e.respondWith(caches.open(VERSION).then(async cache => {
    const navigate = e.request.mode === 'navigate';
    const key = navigate ? 'index.html' : e.request;
    const cached = await cache.match(key, { ignoreSearch: true });
    const update = fresh(navigate ? 'index.html' : e.request).then(res => { if (res.ok) cache.put(key, res.clone()); return res; }).catch(() => cached);
    if (cached) { e.waitUntil(update); return cached; }
    return update;
  }));
});
