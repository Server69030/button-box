/* Service Worker: macht das Soundboard installierbar und offline nutzbar.
   Zuerst wird immer aus dem Netz geladen (so kommen Updates sofort an); nur ohne Netz kommt die gespeicherte Kopie. */
const VERSION = 'sbx-76d0569286';
const CORE = [
  "./",
  "admin.html",
  "controller.html",
  "css/admin.css",
  "css/common.css",
  "css/controller.css",
  "css/media.css",
  "css/mixer.css",
  "css/sampler.css",
  "css/spotify.css",
  "css/style.css",
  "css/theme.css",
  "icons/apple-touch-icon.png",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/icon-maskable-512.png",
  "index.html",
  "js/admin.js",
  "js/audio.js",
  "js/backup.js",
  "js/bridge.js",
  "js/common/access.js",
  "js/common/controls.js",
  "js/common/link.js",
  "js/common/peer.js",
  "js/controller/controller.js",
  "js/editor.js",
  "js/gamepad.js",
  "js/gridedit.js",
  "js/items.js",
  "js/keyboard.js",
  "js/library.js",
  "js/libui.js",
  "js/main.js",
  "js/media/host.js",
  "js/media/page.js",
  "js/menu.js",
  "js/mixer.js",
  "js/mixer/console.js",
  "js/perm.js",
  "js/rooms.js",
  "js/sampler/engine.js",
  "js/sampler/ui.js",
  "js/spotify/auth.js",
  "js/spotify/engine.js",
  "js/spotify/player.js",
  "js/state.js",
  "js/ui.js",
  "js/upload.js",
  "manifest.webmanifest",
  "media.html",
  "mixer.html",
  "sampler.html",
  "spotify.html"
];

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
