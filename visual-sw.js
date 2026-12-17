/* Only the public, read-only view and its two visual assets belong in this cache.
   Change the cache id when any of those three files changes. */
'use strict';
const PREFIX = 'omar-ps4-visual-';
const CACHE = PREFIX + '20261217-1';
const VIEW = '/assets/offline-view.html';
const ART = '/assets/omar-interface.png';
const CSS = '/assets/style.css';

self.addEventListener('install', event => {
  // A failed download must not replace the working version.
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll([
    new Request(VIEW, {cache: 'no-cache'}),
    new Request(CSS, {cache: 'no-cache'}),
    ART
  ])));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(key => key.startsWith(PREFIX) && key !== CACHE)
      .map(key => caches.delete(key))
  )));
});

async function networkOrView(request, fallback) {
  let response;
  try {
    response = await fetch(request);
    if (response.status < 500) return response;
  } catch (_) {
    // The page can still show contact information without a connection.
  }
  return (await caches.match(fallback, {cacheName: CACHE})) || response || Response.error();
}

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || request.headers.has('range')) return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  const path = url.pathname;
  if (request.mode === 'navigate' && request.destination === 'document' &&
      (path === '/' || path === '/index.html')) {
    event.respondWith(networkOrView(request, VIEW));
  } else if (!url.search && ((path === ART && request.destination === 'image') ||
                            (path === CSS && request.destination === 'style'))) {
    event.respondWith(networkOrView(request, path));
  }
});
