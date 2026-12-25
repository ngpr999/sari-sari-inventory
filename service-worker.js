const CACHE = "sari-v1";
const FILES = ["./", "index.html", "css/style.css", "js/storage.js", "js/inventory.js", "js/backup.js", "js/app.js", "manifest.json", "icons/icon-192.png", "icons/icon-512.png"];

// Save a copy of the app on the phone
self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(FILES)));
  self.skipWaiting();
});

// Use the internet first; use the saved copy when offline
self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;
  event.respondWith(fetch(event.request).then(response => {
    if (response.ok) {
      const copy = response.clone();
      event.waitUntil(caches.open(CACHE).then(cache => cache.put(event.request, copy)));
    }
    return response;
  }).catch(() => caches.match(event.request, { ignoreSearch: true })));
});
