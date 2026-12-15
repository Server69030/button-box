/* Service Worker: macht das Soundboard installierbar und offline nutzbar.
   Zuerst wird immer aus dem Netz geladen (so kommen Updates sofort an); nur ohne Netz kommt die gespeicherte Kopie. */
const VERSION = 'sbx-__VERSION__';
const CORE = __FILES__;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION)
    .then(c => Promise.allSettled(CORE.map(u => c.add(u))))      // eine fehlende Datei verhindert die Installation nicht
    .then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET') return;
  // nur eigene Dateien und PeerJS; Spotify, Lyrics usw. gehen immer direkt ins Netz
  if (u.origin !== self.location.origin && !u.href.startsWith('https://cdn.jsdelivr.net/npm/peerjs')) return;
  e.respondWith(
    fetch(r).then(res => {
      if (res.ok || res.type === 'opaque') { const copy = res.clone(); caches.open(VERSION).then(c => c.put(r, copy)); }
      return res;
    }).catch(() => caches.match(r, { ignoreSearch: true }).then(m => m || (r.mode === 'navigate' ? caches.match('index.html') : Response.error())))
  );
});
