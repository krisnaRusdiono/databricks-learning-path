// Service worker: makes the app installable and usable offline.
// Install: cache the page and every file it references (scripts, styles, icons), so no file list
// needs maintaining here. Then serve from cache and refresh each file in the background
// (stale-while-revalidate): content updates appear on the next visit, offline keeps working.
// Bump CACHE only when this file's own logic changes; lesson edits need no bump.
const CACHE = 'dbx-path-v1';
const FONTS = ['https://fonts.googleapis.com', 'https://fonts.gstatic.com'];

self.addEventListener('install', e => e.waitUntil((async () => {
  const cache = await caches.open(CACHE);
  const page = await fetch('./', {cache: 'no-cache'});
  const html = await page.clone().text();
  const files = [...html.matchAll(/(?:src|href)="([^"#:?]+)"/g)].map(m => m[1]);
  await cache.put('./', page);
  await cache.addAll([...new Set(['manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', ...files])]);
  await self.skipWaiting();
})()));

self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));

self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET') return;
  if (url.origin !== location.origin && !FONTS.includes(url.origin)) return;
  // Every page load is the same single page; its #hash never reaches the network.
  const key = req.mode === 'navigate' ? './' : req;
  const fresh = caches.open(CACHE).then(cache => fetch(req).then(res => {
    if (res.ok || res.type === 'opaque') cache.put(key, res.clone());
    return res;
  }));
  e.waitUntil(fresh.catch(() => {}));
  e.respondWith(caches.match(key, {ignoreSearch: true}).then(hit => hit || fresh));
});
