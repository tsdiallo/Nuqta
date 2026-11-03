const CACHE = "nuqta-v9";
// Recitations downloaded from the surah pages (see src/features/quran/audio-cache.ts).
const AUDIO_CACHE = "nuqta-quran-audio";
const AUDIO_HOSTS = ["everyayah.com", "audio.qurancdn.com", "verses.quran.com"];
const AUDIO = ["alif", "ba", "ta", "tha", "jim", "ha-emphatic", "kha", "dal", "dhal", "ra", "zay", "sin", "shin", "sad", "dad", "tah", "zah", "ayn", "ghayn", "fa", "qaf", "kaf", "lam", "mim", "nun", "ha", "waw", "ya"].map((name) => `/audio/lettres/${name}.mp3`);
const SHELL = ["/", "/parcours", "/memoriser", "/revisions", "/profil", "/offline", "/data/curriculum_arabe.json", "/manifest.webmanifest", "/icons/nuqta.svg", "/icons/icon-192.png", "/icons/icon-512.png", "/icons/apple-touch-icon.png", "/audio/voyelles/ba-bou-bi.mp3", ...AUDIO];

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
    const routes = ["/entrainement", "/ecriture", "/coran"];
    for (const level of curriculum.niveaux) {
      routes.push(`/parcours/${level.id}`, `/test/${level.id}`);
      for (const unit of level.unites) for (const lesson of unit.lecons) routes.push(`/lecon/${lesson.id}`);
    }
    for (const route of routes) await cacheRoute(cache, route);
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((key) => key !== CACHE && key !== REMINDER_CACHE && key !== AUDIO_CACHE).map((key) => caches.delete(key)))).then(() => self.clients.claim()));
});

// URLs of the downloaded recitations, kept in memory so a fetch can tell at once whether to
// answer from the device; every other audio request goes to the network untouched. Pages post
// "nuqta-audio-changed" after a download or a deletion.
let storedAudio = new Set();
let storedAudioReady = refreshStoredAudio();

async function refreshStoredAudio() {
  const keys = await (await caches.open(AUDIO_CACHE)).keys();
  storedAudio = new Set(keys.map((request) => request.url));
}

self.addEventListener("message", (event) => {
  if (event.data?.type === "nuqta-audio-changed") event.waitUntil(storedAudioReady = refreshStoredAudio());
});

// A downloaded recitation, served from the cache; media elements ask for byte ranges, and
// Safari only plays a range answered with 206 Partial Content.
async function cachedAudio(request) {
  await storedAudioReady;
  const cached = await (await caches.open(AUDIO_CACHE)).match(request.url);
  if (!cached) return fetch(request);
  const range = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get("range") || "");
  if (!range) return cached;
  const body = await cached.arrayBuffer();
  const start = range[1] ? Number(range[1]) : Math.max(0, body.byteLength - Number(range[2]));
  const end = range[1] && range[2] ? Math.min(Number(range[2]), body.byteLength - 1) : body.byteLength - 1;
  if (start >= body.byteLength || start > end) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${body.byteLength}` } });
  return new Response(body.slice(start, end + 1), {
    status: 206,
    headers: { "Content-Type": cached.headers.get("Content-Type") || "audio/mpeg", "Content-Range": `bytes ${start}-${end}/${body.byteLength}`, "Content-Length": String(end - start + 1), "Accept-Ranges": "bytes" },
  });
}

self.addEventListener("fetch", (event) => {
  if (AUDIO_HOSTS.includes(new URL(event.request.url).hostname)) {
    if (event.request.method === "GET" && storedAudio.has(event.request.url)) event.respondWith(cachedAudio(event.request));
    return;
  }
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

// Daily reminder (Periodic Background Sync, Chromium installed app). Mirrors shouldRemind() in
// src/features/reminders/reminder.ts: remind after the chosen time if nothing was practiced today.
const REMINDER_TAG = "nuqta-daily-reminder";
const REMINDER_CACHE = "nuqta-reminder";

function localDayKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function readLearningState() {
  return new Promise((resolve) => {
    const request = indexedDB.open("keyval-store");
    // Same upgrade as idb-keyval, so opening first never leaves the app without its store.
    request.onupgradeneeded = () => request.result.createObjectStore("keyval");
    request.onerror = () => resolve(undefined);
    request.onsuccess = () => {
      const database = request.result;
      const read = database.transaction("keyval", "readonly").objectStore("keyval").get("nuqta:learning-state:v1");
      read.onsuccess = () => { resolve(read.result); database.close(); };
      read.onerror = () => { resolve(undefined); database.close(); };
    };
  });
}

async function remindIfDue() {
  const state = await readLearningState();
  const reminder = state?.preferences?.reminder;
  if (!reminder?.enabled || !/^([01]\d|2[0-3]):[0-5]\d$/.test(reminder.time)) return;
  const now = new Date();
  const today = localDayKey(now);
  if (state.activity?.days?.[today] !== undefined) return;
  const [hours, minutes] = reminder.time.split(":").map(Number);
  if (now.getHours() * 60 + now.getMinutes() < hours * 60 + minutes) return;
  const cache = await caches.open(REMINDER_CACHE);
  const last = await cache.match("/last-shown");
  if (last && (await last.text()) === today) return;
  await self.registration.showNotification("Nuqta", {
    body: "Quelques minutes d’arabe pour garder votre série ?",
    tag: REMINDER_TAG,
    icon: "/icons/icon-192.png",
    badge: "/icons/icon-192.png",
  });
  await cache.put("/last-shown", new Response(today));
}

self.addEventListener("periodicsync", (event) => {
  if (event.tag === REMINDER_TAG) event.waitUntil(remindIfDue());
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    if (windows[0]) return windows[0].focus();
    return self.clients.openWindow("/");
  })());
});
