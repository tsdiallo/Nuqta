import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import raw from "../../../public/data/quran/index.json";
import { quranIndexSchema } from "./data";
import { loadTranslation, translationById, translationPath, TRANSLATIONS } from "./translations";

const index = quranIndexSchema.parse(raw);

describe("French translations", () => {
  it("names each translation with its publisher, version and source", () => {
    expect(TRANSLATIONS.map((translation) => translation.id)).toEqual(["hamidullah", "maach", "noor"]);
    for (const translation of TRANSLATIONS) {
      expect(translation.publisher).not.toBe("");
      expect(translation.version).not.toBe("");
      expect(translation.source).toMatch(/^https:\/\//);
    }
    expect(translationById("maach").name).toBe("Rachid Maach");
  });

  it("holds a non-empty text for every verse of both QuranEnc translations", () => {
    for (const id of ["maach", "noor"] as const) {
      let verses = 0;
      for (const surah of index.surahs) {
        const data = JSON.parse(readFileSync(`public${translationPath(id, surah.n)}`, "utf8")) as [string, string][];
        expect(data).toHaveLength(surah.verses);
        expect(data.every(([text]) => text.trim().length > 0)).toBe(true);
        verses += data.length;
      }
      expect(verses).toBe(6236);
    }
  });

  it("loads Hamidullah from the verse itself and the others per surah", async () => {
    const verses = [{ n: 1, juz: 1, hizb: 1, rub: 1, page: 1, words: ["x"], fr: "Au nom d'Allah", tj: [] }];
    expect(await loadTranslation("hamidullah", 1, verses)).toEqual([{ text: "Au nom d'Allah", notes: "" }]);
    const fetcher = vi.fn(async () => new Response(JSON.stringify([["Texte", "[1] Note"]])));
    expect(await loadTranslation("maach", 1, verses, fetcher as unknown as typeof fetch)).toEqual([{ text: "Texte", notes: "[1] Note" }]);
    const failing = vi.fn(async () => new Response("", { status: 404 }));
    expect(await loadTranslation("noor", 1, verses, failing as unknown as typeof fetch)).toBeNull();
  });
});
