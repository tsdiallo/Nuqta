import { describe, expect, it, vi } from "vitest";
import { countStoredVerses, deleteSurahAudio, downloadSurahAudio, surahAudioUrls, type CacheLike } from "./audio-cache";

function memoryCache() {
  const entries = new Map<string, Response>();
  const cache: CacheLike = {
    match: async (request) => entries.get(String(request)),
    put: async (request, response) => void entries.set(String(request), response),
    delete: async (request) => entries.delete(String(request)),
  };
  return { cache, entries };
}

describe("surah audio for offline listening", () => {
  it("downloads only the missing verses and reports progress", async () => {
    const { cache, entries } = memoryCache();
    entries.set("https://everyayah.com/data/Alafasy_128kbps/114001.mp3", new Response("1"));
    const fetcher = vi.fn(async () => new Response("audio"));
    const progress: number[] = [];
    const stored = await downloadSurahAudio(114, 6, { cache, fetcher: fetcher as unknown as typeof fetch, onProgress: (count) => progress.push(count) });
    expect(stored).toBe(6);
    expect(fetcher).toHaveBeenCalledTimes(5);
    expect(fetcher).toHaveBeenCalledWith("https://everyayah.com/data/Alafasy_128kbps/114006.mp3", expect.objectContaining({ mode: "cors" }));
    expect(progress[0]).toBe(1);
    expect(progress.at(-1)).toBe(6);
    expect(await countStoredVerses(114, 6, cache)).toBe(6);
    await deleteSurahAudio(114, 6, cache);
    expect(await countStoredVerses(114, 6, cache)).toBe(0);
  });

  it("uses the reciter's own audio host", () => {
    expect(surahAudioUrls(114, 2, "sudais")).toEqual(["https://verses.quran.com/Sudais/mp3/114001.mp3", "https://verses.quran.com/Sudais/mp3/114002.mp3"]);
  });

  it("stops when cancelled and fails on a server error", async () => {
    const { cache } = memoryCache();
    const controller = new AbortController();
    const fetcher = vi.fn(async () => { controller.abort(); return new Response("audio"); });
    expect(await downloadSurahAudio(2, 286, { cache, fetcher: fetcher as unknown as typeof fetch, signal: controller.signal, concurrency: 1 })).toBe(1);
    const failing = vi.fn(async () => new Response("", { status: 404 }));
    await expect(downloadSurahAudio(1, 7, { cache, fetcher: failing as unknown as typeof fetch })).rejects.toThrow("Audio 404");
  });
});
