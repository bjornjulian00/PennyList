// Makes the app open with no network and without asking the server for anything.
// Every file is stored on the phone when the app is installed and served from there.
// To ship a change: edit the files, bump VERSION, deploy. The phone notices this file
// changed, fetches everything once, and shows the new version the next time it opens.

var VERSION = "1";
var FILES = ["/", "/style.css", "/app.js", "/manifest.json", "/icon-180.png"];

self.addEventListener("install", function (e) {
  self.skipWaiting();							// Take over as soon as the files are in
  e.waitUntil(caches.open(VERSION).then(function (cache) {
    return cache.addAll(FILES);						// Fetch every file once
  }));
});

self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (names) {
    return Promise.all(names.filter(function (name) {
      return name !== VERSION;						// Any older version
    }).map(function (name) {
      return caches.delete(name);					// Throw it away
    }));
  }));
});

self.addEventListener("fetch", function (e) {
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(function (hit) {
    return hit || fetch(e.request);					// From the phone, or the network if it is not stored
  }));
});
