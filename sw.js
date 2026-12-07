"use strict";

const CACHE_VERSION = 9;
const CACHE_PREFIX = "qauipsiz-orta-";
const CACHE_NAME = CACHE_PREFIX + CACHE_VERSION;
const APP_SHELL = [
  "./",
  "./index.html",
  "./manifest.json",
  "./css/styles.css",
  "./js/i18n.js",
  "./js/storage.js",
  "./js/config.js",
  "./js/planner.js",
  "./js/guide-data.js",
  "./js/guide.js",
  "./js/psychologist.js",
  "./js/lexicon.js",
  "./js/analyzer.js",
  "./js/scenarios.js",
  "./js/advice.js",
  "./js/evidence.js",
  "./js/box.js",
  "./js/quiz.js",
  "./js/stats.js",
  "./js/presentation.js",
  "./js/app.js",
  "./assets/icon.svg",
  "./assets/icon-192.png",
  "./assets/icon-512.png",
  "./assets/social-preview.png"
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(function (cache) { return cache.addAll(APP_SHELL); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys()
      .then(function (keys) {
        return Promise.all(keys.filter(function (key) {
          return key.indexOf(CACHE_PREFIX) === 0 && key !== CACHE_NAME;
        }).map(function (key) { return caches.delete(key); }));
      })
      .then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (event) {
  if (event.request.method !== "GET") return;
  const requestUrl = new URL(event.request.url);
  if (requestUrl.origin !== self.location.origin || requestUrl.href.indexOf(self.registration.scope) !== 0) return;
  event.respondWith(
    caches.open(CACHE_NAME).then(function (cache) {
      return cache.match(event.request).then(function (cached) {
        if (cached) return cached;
        return fetch(event.request).then(function (response) {
          if (response && response.ok) {
            const copy = response.clone();
            cache.put(event.request, copy);
          }
          return response;
        });
      });
    })
  );
});
