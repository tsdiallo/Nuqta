import { IS_MOBILE_APP } from "@/features/platform";
import { verseAudioUrl, type ReciterId } from "./data";

// Shared with public/sw-v2.js, which serves these files offline.
export const AUDIO_CACHE = "nuqta-quran-audio";

export type CacheLike = Pick<Cache, "match" | "put" | "delete">;

export function surahAudioUrls(surah: number, verseCount: number, reciter: ReciterId = "alafasy"): string[] {
  return Array.from({ length: verseCount }, (_, index) => verseAudioUrl(surah, index + 1, reciter));
}

// Downloads are served offline by the service worker, which the mobile app does not have.
export function canStoreAudio(): boolean {
  return !IS_MOBILE_APP && typeof window !== "undefined" && "caches" in window && "serviceWorker" in navigator;
}

export async function countStoredVerses(surah: number, verseCount: number, cache: CacheLike, reciter: ReciterId = "alafasy"): Promise<number> {
  const stored = await Promise.all(surahAudioUrls(surah, verseCount, reciter).map(async (url) => Boolean(await cache.match(url))));
  return stored.filter(Boolean).length;
}

// Downloads the verses not stored yet, a few at a time; stops cleanly when aborted.
export async function downloadSurahAudio(surah: number, verseCount: number, { cache, fetcher = fetch, signal, onProgress, concurrency = 4, reciter = "alafasy" }: { cache: CacheLike; fetcher?: typeof fetch; signal?: AbortSignal; onProgress?(stored: number): void; concurrency?: number; reciter?: ReciterId }): Promise<number> {
  const urls = surahAudioUrls(surah, verseCount, reciter);
  let stored = 0;
  const missing: string[] = [];
  for (const url of urls) {
    if (await cache.match(url)) stored += 1;
    else missing.push(url);
  }
  onProgress?.(stored);
  let next = 0;
  async function worker() {
    while (next < missing.length && !signal?.aborted) {
      const url = missing[next];
      next += 1;
      const response = await fetcher(url, { mode: "cors", signal });
      if (!response.ok) throw new Error(`Audio ${response.status}`);
      await cache.put(url, response);
      stored += 1;
      onProgress?.(stored);
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, missing.length) }, worker));
  return stored;
}

export async function deleteSurahAudio(surah: number, verseCount: number, cache: CacheLike, reciter: ReciterId = "alafasy"): Promise<void> {
  await Promise.all(surahAudioUrls(surah, verseCount, reciter).map((url) => cache.delete(url)));
}

// The service worker keeps the list of downloaded files in memory: tell it to read it again.
export async function notifyAudioChanged(): Promise<void> {
  const registration = await navigator.serviceWorker?.ready;
  registration?.active?.postMessage({ type: "nuqta-audio-changed" });
}
