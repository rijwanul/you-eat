/* Offline shell + cached assets. YouTube itself always needs the network. Bump VERSION on each release. */
const VERSION = 'youeat-v1';
const SHELL = ['./', 'index.html', 'css/app.css', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png',
  'js/strings.js', 'js/store.js', 'js/pin.js', 'js/detector.js', 'js/settings-ui.js', 'js/videos.js', 'js/setup.js', 'js/training.js', 'js/app.js',
  'vendor/lucide/lucide.min.js', 'vendor/mediapipe/vision_bundle.mjs', 'models/face_landmarker.task'];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;   // YouTube and its API are never cached
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
    return res;
  })));
});
