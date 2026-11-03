import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import rawIndex from "../../../public/data/quran/index.json";
import { parseVerseReference, quranIndexSchema, SURAH_COUNT, surahDataPath, surahSchema, toArabicDigits, VERSE_COUNT, verseAudioUrl, verseText, wordAudioUrl } from "./data";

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

describe("navigation data", () => {
  it("starts the 60 hizb and 604 pages in order, from 1:1", () => {
    expect(index.hizb[0]).toEqual({ hizb: 1, surah: 1, verse: 1 });
    expect(index.pages[0]).toEqual({ page: 1, surah: 1, verse: 1 });
    expect(index.pages.at(-1)?.page).toBe(604);
    const ayatAlKursi = surahs[1].verses[254];
    expect({ page: ayatAlKursi.page, juz: ayatAlKursi.juz }).toEqual({ page: 42, juz: 3 });
  });

  it("reads a verse reference typed by the learner", () => {
    expect(parseVerseReference("2:255", index.surahs)).toEqual({ surah: 2, verse: 255 });
    expect(parseVerseReference(" 18.10 ", index.surahs)).toEqual({ surah: 18, verse: 10 });
    expect(parseVerseReference("36", index.surahs)).toEqual({ surah: 36, verse: 1 });
    expect(parseVerseReference("2:287", index.surahs)).toBeNull();
    expect(parseVerseReference("115:1", index.surahs)).toBeNull();
    expect(parseVerseReference("baqara", index.surahs)).toBeNull();
  });

  it("builds each reciter's verse URL", () => {
    expect(verseAudioUrl(1, 1, "husary")).toBe("https://everyayah.com/data/Husary_128kbps/001001.mp3");
    expect(verseAudioUrl(1, 1)).toContain("Alafasy_128kbps");
    expect(verseAudioUrl(2, 255, "sudais")).toBe("https://verses.quran.com/Sudais/mp3/002255.mp3");
  });
});
