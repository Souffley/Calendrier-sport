// Service worker : garde une copie de l'appli pour qu'elle s'ouvre même sans internet.
// Quand tu modifies l'appli, change le numéro de version ci-dessous.
const CACHE = "calendrier-sport-v6";
const FILES = ["./", "index.html", "style.css?v=6", "app.js?v=6", "icons.js?v=6", "manifest.json", "icons/icon-192.png", "icons/icon-512.png"];

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(FILES)));
  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
  );
  self.clients.claim();
});

// On essaie d'abord internet (pour avoir la dernière version), sinon la copie.
// « no-cache » oblige le navigateur à vérifier qu'il a bien la dernière version de chaque fichier.
self.addEventListener("fetch", event => {
  if (event.request.method !== "GET" || !event.request.url.startsWith(self.location.origin)) return;
  event.respondWith(
    fetch(event.request.url, { cache: "no-cache" })
      .then(response => {
        const copy = response.clone();
        caches.open(CACHE).then(cache => cache.put(event.request, copy));
        return response;
      })
      .catch(() => caches.match(event.request))
  );
});
