// Работа без интернета: всё приложение сохраняется на телефоне при первом открытии.
// ВАЖНО: при каждой выкладке меняйте VERSION, иначе у пользователей останется старая версия.
const VERSION = '2026-12-23-5';
const CACHE = `aira-app-${VERSION}`;
const FILES = [
  './', 'index.html', 'manifest.webmanifest', 'css/app.css',
  'js/data.js', 'js/i18n.js', 'js/app.js', 'js/store.js', 'js/search.js', 'js/docviews.js', 'js/body3d.js', 'js/figure.js', 'js/pwa.js', 'js/backup.js',
  'vendor/three.module.min.js', 'vendor/OrbitControls.js', 'vendor/pdf.min.mjs', 'vendor/pdf.worker.min.mjs',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png', 'icons/apple-touch-icon.png', 'icons/favicon-64.png',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('aira-app-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
// новая версия включается, только когда пользователь нажал «Обновить»
self.addEventListener('message', e => { if (e.data === 'update') self.skipWaiting(); });

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = e.request.mode === 'navigate' ? await cache.match('./') : await cache.match(e.request, { ignoreSearch: true });
    return hit || fetch(e.request);
  })());
});
