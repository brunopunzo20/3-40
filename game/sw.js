/* 3:40 — service worker: tiene tutto il gioco in memoria per giocare offline. */
const CACHE = '340-v1';
importScripts('js/data.js');
const FILES = ['./', 'index.html', 'css/style.css', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png',
  'js/data.js', 'js/engine.js', 'js/timer.js', 'js/scares.js', 'js/audio.js', 'js/fx.js', 'js/render.js', 'js/main.js',
  ...Object.values(Data.IMAGES)];

self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(hit => hit || fetch(e.request).then(res => {
    // anche i caratteri di Google Fonts restano disponibili offline
    if (res.ok || res.type === 'opaque') { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
    return res;
  })));
});
