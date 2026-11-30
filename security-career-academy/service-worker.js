/* Security Career Academy — offline cache.
   Strategy: app shell is cached on install. JSON content uses
   "network first, fall back to cache" so new content shows up as soon as
   you are online, but lessons still open without a connection.
   Bump CACHE_VERSION whenever you ship a new build. */
var CACHE_VERSION = "sca-v1";

var APP_SHELL = [
  "./",
  "index.html",
  "manifest.json",
  "css/style.css",
  "css/components.css",
  "css/responsive.css",
  "js/icons.js",
  "js/language.js",
  "js/storage.js",
  "js/data-loader.js",
  "js/navigation.js",
  "js/quiz-engine.js",
  "js/app.js",
  "data/config.json",
  "data/courses.json",
  "data/lessons.json",
  "data/quiz-fire-safety.json",
  "assets/icons/icon.svg",
  "assets/icons/icon-192.png",
  "assets/icons/icon-512.png",
  "assets/images/hero-pattern.svg"
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE_VERSION).then(function (cache) { return cache.addAll(APP_SHELL); })
  );
  self.skipWaiting();
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE_VERSION; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (event) {
  var req = event.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);

  // Google Fonts: cache what we can, never block the app on it
  if (url.origin !== location.origin) {
    if (/fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) {
      event.respondWith(
        caches.open(CACHE_VERSION).then(function (cache) {
          return cache.match(req).then(function (hit) {
            var fetched = fetch(req).then(function (res) { cache.put(req, res.clone()); return res; }).catch(function () { return hit; });
            return hit || fetched;
          });
        })
      );
    }
    return;
  }

  // JSON content: network first
  if (url.pathname.indexOf("/data/") !== -1) {
    event.respondWith(
      fetch(req).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE_VERSION).then(function (c) { c.put(req, copy); });
        return res;
      }).catch(function () { return caches.match(req); })
    );
    return;
  }

  // Everything else: cache first, then network
  event.respondWith(
    caches.match(req).then(function (hit) {
      return hit || fetch(req).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE_VERSION).then(function (c) { c.put(req, copy); });
        return res;
      });
    })
  );
});
