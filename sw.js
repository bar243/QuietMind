/* Quiet — service worker (offline support)
   Bump the version string below whenever you change any file,
   so phones pick up the new version. */
const VERSION = "quiet-v1";
const SHELL = VERSION + "-shell";
const RUNTIME = VERSION + "-runtime";

/* App files that must work offline (relative → works in a GitHub Pages subfolder) */
const SHELL_FILES = [
  "./",
  "./index.html",
  "./style.css",
  "./content.js",
  "./app.js",
  "./manifest.webmanifest",
  "./icon-192.png",
  "./icon-512.png",
];

/* Bundled artwork images to warm into the cache (so art shows offline) */
const ART_WARM = [
  "https://www.artic.edu/iiif/2/2d484387-2509-5e8e-2c43-22f9981972eb/full/843,/0/default.jpg",
  "https://www.artic.edu/iiif/2/6644829f-f292-c5c4-a73c-0356a6fdbf0d/full/843,/0/default.jpg",
  "https://www.artic.edu/iiif/2/0675f9a9-1a7b-c90a-3bb6-7f7be2afb678/full/843,/0/default.jpg",
];

self.addEventListener("install", (e) => {
  e.waitUntil((async () => {
    const shell = await caches.open(SHELL);
    await shell.addAll(SHELL_FILES);                 // must succeed
    const rt = await caches.open(RUNTIME);           // art is best-effort
    await Promise.allSettled(ART_WARM.map(async (u) => {
      try { const res = await fetch(new Request(u, { mode: "no-cors" })); await rt.put(u, res); } catch (_) {}
    }));
    self.skipWaiting();
  })());
});

self.addEventListener("activate", (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => !k.startsWith(VERSION)).map(k => caches.delete(k)));
    self.clients.claim();
  })());
});

async function staleWhileRevalidate(req) {
  const cache = await caches.open(RUNTIME);
  const cached = await cache.match(req);
  const network = fetch(req).then(res => {
    if (res && (res.ok || res.type === "opaque")) cache.put(req, res.clone());
    return res;
  }).catch(() => null);
  return cached || (await network) || fetch(req);
}

self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);

  // Museum art + API → cache and revalidate (stays available offline once seen)
  if (url.hostname === "www.artic.edu" || url.hostname === "api.artic.edu") {
    e.respondWith(staleWhileRevalidate(e.request));
    return;
  }
  // Wikipedia live cards → network first, no offline requirement
  if (url.hostname.endsWith("wikipedia.org")) {
    e.respondWith(fetch(e.request).catch(() => caches.match(e.request)));
    return;
  }
  // App shell → cache first
  if (url.origin === self.location.origin) {
    e.respondWith(caches.match(e.request).then(r => r || fetch(e.request)));
    return;
  }
});
