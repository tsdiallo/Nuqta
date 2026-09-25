import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import rawIndex from "../../../public/data/quran/index.json";
import { quranIndexSchema, SURAH_COUNT, surahDataPath, surahSchema, toArabicDigits, VERSE_COUNT, verseAudioUrl, verseText, wordAudioUrl } from "./data";

const index = quranIndexSchema.parse(rawIndex);
const surahs = index.surahs.map((summary) => surahSchema.parse(JSON.parse(readFileSync(join(process.cwd(), "public", surahDataPath(summary.n)), "utf8"))));

describe("imported Quran", () => {
  it("holds the 114 surahs and 6236 verses, in order", () => {
    expect(surahs).toHaveLength(SURAH_COUNT);
    expect(surahs.reduce((sum, surah) => sum + surah.verses.length, 0)).toBe(VERSE_COUNT);
    surahs.forEach((surah, position) => {
      expect(surah.n).toBe(position + 1);
      expect(surah.verses.length).toBe(index.surahs[position].verses);
      expect(surah.verses.map((verse) => verse.n)).toEqual(surah.verses.map((_, verse) => verse + 1));
    });
  });

  it("is unchanged since the import (SHA-256 of the text)", () => {
    const hash = createHash("sha256");
    for (const surah of surahs) for (const verse of surah.verses) hash.update(`${surah.n}:${verse.n}|${verseText(verse)}\n`);
    expect(hash.digest("hex")).toBe(index.checksum);
  });

  it("carries the Tanzil notice, a translation for every verse and the basmala apart", () => {
    for (const surah of surahs) {
      expect(surah.source.license).toContain("Tanzil Project");
      expect(surah.verses.every((verse) => verse.fr.length > 0)).toBe(true);
    }
    expect(surahs[0].bismillah).toBeNull();
    expect(surahs[8].bismillah).toBeNull();
    expect(surahs.filter((surah) => surah.bismillah !== null)).toHaveLength(112);
  });

  it("starts the 30 juz in order", () => {
    expect(index.juz.map((part) => part.juz)).toEqual(Array.from({ length: 30 }, (_, part) => part + 1));
    expect(index.juz[0]).toEqual({ juz: 1, surah: 1, verse: 1 });
  });
});

describe("audio and display helpers", () => {
  it("builds the reciter and word-by-word URLs", () => {
    expect(verseAudioUrl(2, 255)).toBe("https://everyayah.com/data/Alafasy_128kbps/002255.mp3");
    expect(wordAudioUrl(1, 1, 3)).toBe("https://audio.qurancdn.com/wbw/001_001_003.mp3");
  });

  it("writes verse numbers in Arabic-Indic digits", () => {
    expect(toArabicDigits(255)).toBe("٢٥٥");
  });
});
