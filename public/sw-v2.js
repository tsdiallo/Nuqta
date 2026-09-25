const CACHE = "nuqta-v4";
const AUDIO = ["alif", "ba", "ta", "tha", "jim", "ha-emphatic", "kha", "dal", "dhal", "ra", "zay", "sin", "shin", "sad", "dad", "tah", "zah", "ayn", "ghayn", "fa", "qaf", "kaf", "lam", "mim", "nun", "ha", "waw", "ya"].map((name) => `/audio/lettres/${name}.mp3`);
const SHELL = ["/", "/parcours", "/revisions", "/profil", "/offline", "/data/curriculum_arabe.json", "/manifest.webmanifest", "/icons/nuqta.svg", "/icons/icon-192.png", "/icons/icon-512.png", "/icons/apple-touch-icon.png", "/audio/voyelles/ba-bou-bi.mp3", ...AUDIO];

async function cacheRoute(cache, path) {
  try {
    const response = await fetch(path);
    if (!response.ok) return;
    await cache.put(path, response.clone());
    const html = await response.text();
    const assets = [...html.matchAll(/(?:src|href)=["']([^"']+)["']/g)].map((match) => match[1]).filter((url) => url.startsWith("/_next/"));
    await Promise.all(assets.map(async (asset) => { try { const result = await fetch(asset); if (result.ok) await cache.put(asset, result); } catch { /* retried at runtime */ } }));
  } catch { /* a later online visit can populate the cache */ }
}

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(SHELL);
    const curriculum = await (await fetch("/data/curriculum_arabe.json")).json();
    const routes = ["/entrainement"];
    for (const level of curriculum.niveaux) {
      routes.push(`/parcours/${level.id}`, `/test/${level.id}`);
      for (const unit of level.unites) for (const lesson of unit.lecons) routes.push(`/lecon/${lesson.id}`);
    }
    for (const route of routes) await cacheRoute(cache, route);
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)))).then(() => self.clients.claim()));
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET" || new URL(event.request.url).origin !== self.location.origin) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const response = await fetch(event.request);
      if (response.ok) await cache.put(event.request, response.clone());
      if (response.status === 404 && event.request.mode === "navigate" && !self.navigator.onLine) return (await cache.match("/offline")) || response;
      return response;
    } catch {
      const exact = await cache.match(event.request);
      if (exact) return exact;
      const path = new URL(event.request.url).pathname;
      if (event.request.mode !== "navigate") return Response.error();
      return (await cache.match(path)) || (await cache.match("/offline")) || Response.error();
    }
  })());
});
