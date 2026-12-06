const CACHE_NAME = "card4me-v3";

const FILES_TO_CACHE = [
    "/",
    "/index.html",
    "/style.css",
    "/white-theme.css",
    "/assets/favicon.svg",
    "/manifest.json"
];

self.addEventListener("install", event => {
    self.skipWaiting();

    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(cache => cache.addAll(FILES_TO_CACHE))
    );
});

self.addEventListener("activate", event => {
    event.waitUntil(
        caches.keys()
            .then(keys =>
                Promise.all(
                    keys
                        .filter(key => key !== CACHE_NAME)
                        .map(key => caches.delete(key))
                )
            )
            .then(() => self.clients.claim())
    );
});

self.addEventListener("fetch", event => {
    const request = event.request;

    if (request.method !== "GET") return;

    const url = new URL(request.url);

    if (url.origin !== self.location.origin) return;

    const isPage = request.mode === "navigate";
    const isCSS = url.pathname.endsWith(".css");

    if (isPage || isCSS) {
        event.respondWith(
            fetch(request, { cache: "no-store" })
                .then(response => {
                    if (response.ok && !isCSS) {
                        const copy = response.clone();
                        caches.open(CACHE_NAME)
                            .then(cache => cache.put(request, copy));
                    }
                    return response;
                })
                .catch(async () => {
                    return await caches.match(request) ||
                           await caches.match("/index.html");
                })
        );
        return;
    }

    event.respondWith(
        caches.match(request)
            .then(cached => cached || fetch(request))
    );
});
