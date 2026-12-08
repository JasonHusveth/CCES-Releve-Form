/* Offline support. Network first, so a new upload to GitHub shows up the next time the app opens online;
   the saved copy is used only when there is no connection. No cache name to bump. */
var CACHE = 'releve-form';
var FILES = ['./', 'index.html', 'app.js', 'engine.js', 'help.js', 'species.json', 'manifest.json', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  var same = new URL(e.request.url).origin === location.origin;
  // The app's own files skip the browser's 10-minute copy, so a new upload shows on the next reload.
  e.respondWith((same ? fetch(e.request.url, { cache: 'no-store' }) : fetch(e.request)).then(function (r) {
    if (r && r.ok && new URL(e.request.url).origin === location.origin) { var copy = r.clone(); caches.open(CACHE).then(function (c) { c.put(e.request, copy); }); }
    return r;
  }).catch(function () { return caches.match(e.request, { ignoreSearch: true }).then(function (m) { return m || caches.match('index.html'); }); }));
});
