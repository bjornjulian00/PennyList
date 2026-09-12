// Keeps the app opening with no signal: hand over the copy we have, then quietly fetch a
// fresh one for next time. So a deploy shows up the second time the app is opened.

self.addEventListener("fetch", function (e) {
  if (e.request.method !== "GET") return;			// Saving the list must reach the server
  if (e.request.url.indexOf("/api/") > -1) return;		// So must reading it
  e.respondWith(cached(e.request));				// The app itself can come from the cache
});

function cached(request) {
  var fresh = fetch(request).then(function (res) {
    var copy = res.clone();					// Copy it before the page drinks it
    if (res.ok) {
      caches.open("listease").then(function (cache) {
        cache.put(request, copy);				// Keep it for next time
      });
    }
    return res;
  }).catch(function () {});					// No signal, so nothing to freshen

  return caches.match(request).then(function (hit) {
    if (hit) return hit;					// Hand over what we already have
    return fresh;						// Nothing cached yet, so wait for the network
  });
}
