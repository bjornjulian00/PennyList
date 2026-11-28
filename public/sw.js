// Cache-first. Bump VERSION to deploy changes.

var VERSION = "17";
var FILES = ["/", "/style.css", "/app.js", "/manifest.json", "/icon-180.png"];

self.addEventListener("install", function (e) {
  self.skipWaiting();
  e.waitUntil(caches.open(VERSION).then(function (cache) {
    return cache.addAll(FILES);
  }));
});

self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (names) {
    return Promise.all(names.filter(function (name) {
      return name !== VERSION;
    }).map(function (name) {
      return caches.delete(name);
    }));
  }));
});

self.addEventListener("fetch", function (e) {
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(function (hit) {
    return hit || fetch(e.request);
  }));
});
