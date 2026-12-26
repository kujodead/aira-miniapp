// Работа без интернета: лёгкий каркас приложения кэшируется при установке,
// а тяжёлые библиотеки в vendor/ (pdf.js, pdf-lib) кэшируются лениво при первом использовании.
// ВАЖНО: при каждой выкладке меняйте VERSION, иначе у пользователей останется старая версия.
const VERSION = '2026-12-26-3';
const CACHE = `aira-app-${VERSION}`;
const VENDOR_CACHE = 'aira-vendor-v1';

const CORE_FILES = [
  './', 'index.html', 'manifest.webmanifest', 'css/app.css',
  'js/data.js', 'js/i18n.js', 'js/analytics.js', 'js/app.js', 'js/store.js',
  'js/search.js', 'js/docviews.js', 'js/body2d.js', 'js/figure.js', 'js/export.js', 'js/pdfjs.js', 'js/pwa.js', 'js/backup.js',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png', 'icons/apple-touch-icon.png', 'icons/favicon-64.png',
];

const VENDOR_FILES = [
  'vendor/pdf.min.mjs',
  'vendor/pdf.worker.min.mjs',
  'vendor/pdf-lib.min.js',
];

let vendorWarmP = null;
function warmVendorCache() {
  if (vendorWarmP) return vendorWarmP;
  vendorWarmP = (async () => {
    try {
      const cache = await caches.open(VENDOR_CACHE);
      for (const file of VENDOR_FILES) {
        const hit = await cache.match(file, { ignoreSearch: true });
        if (hit) continue;
        const res = await fetch(file);
        if (res && res.ok) await cache.put(file, res);
      }
    } catch (e) { /* офлайн или прервано — повторим в следующий онлайн-запуск */ }
    finally { vendorWarmP = null; }
  })();
  return vendorWarmP;
}

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE_FILES.map(f => new Request(f, { cache: 'reload' })))));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys
      .filter(k => (k.startsWith('aira-app-') && k !== CACHE) || (k.startsWith('aira-vendor-') && k !== VENDOR_CACHE))
      .map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// новая версия включается, только когда пользователь нажал «Обновить»;
// warm-vendor тихо прогревает pdf.js и pdf-lib в фоне, пока есть сеть.
self.addEventListener('message', e => {
  if (e.data === 'update') self.skipWaiting();
  if (e.data === 'warm-vendor') e.waitUntil(warmVendorCache());
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;

  // Ленивое кэширование vendor/* (runtime cache-first)
  if (url.pathname.includes('/vendor/')) {
    e.respondWith((async () => {
      const cache = await caches.open(VENDOR_CACHE);
      const hit = await cache.match(e.request, { ignoreSearch: true });
      if (hit) return hit;
      const res = await fetch(e.request);
      if (res && res.ok) cache.put(e.request, res.clone());
      return res;
    })());
    return;
  }

  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = e.request.mode === 'navigate' ? await cache.match('./') : await cache.match(e.request, { ignoreSearch: true });
    return hit || fetch(e.request);
  })());
});
