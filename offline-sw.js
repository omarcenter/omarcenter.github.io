/* Omar Center PS4 v2 — offline application-shell and embedded KAR0218 engine cache.
   Generated at build time; the version changes whenever index.html or the bundled KAR0218 engines changes. */
'use strict';
var VERSION = 'kar-29b3492d6944';
var CACHE_NAME = 'omar-center-ps4-' + VERSION;
var INDEX_URL = new URL('index.html', self.registration.scope).href;
var SCOPE_URL = new URL('./', self.registration.scope);
var PRECACHE = ["./", "index.html", "favicon.png", "hosts/wobkot/cache.html", "hosts/wobkot/Cache.manifest", "hosts/wobkot/index.html", "hosts/wobkot/src/kernel.js", "hosts/wobkot/src/lapse.js", "hosts/wobkot/src/main.js", "hosts/wobkot/src/misc.js", "hosts/wobkot/src/ps4/afterglow.js", "hosts/wobkot/src/ps4/impl.js", "hosts/wobkot/src/ps4/payload.bin", "hosts/wobkot/src/thread.js", "hosts/wobkot/src/userland.js", "hosts/wobkot/src/worker.js", "hosts/1404/cache.html", "hosts/1404/Cache.manifest", "hosts/1404/index.html", "hosts/1404/js/chain_afunix.js", "hosts/1404/js/core.js", "hosts/1404/js/int64.js", "hosts/1404/js/jb.js", "hosts/1404/js/mem.js", "hosts/1404/js/ps4_offsets.js", "hosts/1404/js/rpc_worker.js", "hosts/1404/js/stages/01_fire_bh.js", "hosts/1404/js/stages/02_hen_def.js", "hosts/1404/payload.bin", "hosts/1404/rpc_worker.js", "hosts/1405/cache.html", "hosts/1405/Cache.manifest", "hosts/1405/f.ttf", "hosts/1405/goldhen.bin", "hosts/1405/index.html", "hosts/1405/main.js", "hosts/1405/rpc_worker.js"];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      var requests = PRECACHE.map(function (path) {
        return new Request(new URL(path, self.registration.scope).href, { cache: 'reload' });
      });
      return cache.addAll(requests);
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (key) {
        return key.indexOf('omar-center-ps4-') === 0 && key !== CACHE_NAME;
      }).map(function (key) { return caches.delete(key); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (event) {
  var request = event.request;
  if (request.method !== 'GET') return;
  var url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  /* Pages and frames: try the network for freshness, fall back to the exact cached file when offline. */
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).catch(function () {
        return caches.match(request, { ignoreSearch: true }).then(function (hit) {
          if (hit) return hit;
          if (url.pathname === SCOPE_URL.pathname) return caches.match(INDEX_URL);
          return caches.match(INDEX_URL).then(function (index) {
            return index || Response.error();
          });
        });
      })
    );
    return;
  }

  if (url.pathname.indexOf(SCOPE_URL.pathname) !== 0) return;

  /* Local scripts, styles, payloads, fonts and icons: cache-first, then network and remember new same-origin files. */
  event.respondWith(
    caches.match(request, { ignoreSearch: true }).then(function (hit) {
      if (hit) return hit;
      return fetch(request).then(function (response) {
        if (response && response.ok && response.type === 'basic') {
          var copy = response.clone();
          caches.open(CACHE_NAME).then(function (cache) { cache.put(request, copy); });
        }
        return response;
      });
    })
  );
});
