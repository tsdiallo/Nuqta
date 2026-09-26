import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { buildSearchIndex, isArabicQuery, normalizeArabicSearch, normalizeFrenchSearch, searchVerses, type SearchFile } from "./search";

const file = JSON.parse(readFileSync(join(process.cwd(), "public/data/quran/recherche.json"), "utf8")) as SearchFile;
const index = buildSearchIndex(file);
const keys = (query: string) => searchVerses(index, query).map((result) => `${result.surah}:${result.verse}`);

describe("Quran search", () => {
  it("covers the 6236 verses with the Tanzil notice", () => {
    expect(index.entries).toHaveLength(6236);
    expect(index.source.license).toContain("Tanzil Quran Text (Simple Clean");
  });

  it("normalizes Arabic vowels and letter forms, and French accents", () => {
    expect(normalizeArabicSearch("ٱلْحَمْدُ لِلَّهِ")).toBe("الحمد لله");
    expect(normalizeArabicSearch("إِلَىٰ الصَّلَاةِ")).toBe("الي الصلاه");
    expect(normalizeFrenchSearch("Trône, PRIÈRE !")).toBe("trone priere");
    expect(isArabicQuery("salat")).toBe(false);
    expect(isArabicQuery("صلاة")).toBe(true);
  });

  it("finds an Arabic word with or without vowels", () => {
    expect(keys("الصلاة")).toContain("2:3");
    expect(keys("الصَّلَاةَ")).toEqual(keys("الصلاة"));
    expect(keys("الْحَمْدُ لِلَّهِ رَبِّ")).toContain("1:2");
  });

  it("finds the French translation text, all words in any order, without accents", () => {
    expect(keys("somnolence sommeil")).toEqual(["2:255"]);
    expect(keys("SOMMEIL somnolence")).toEqual(["2:255"]);
    expect(keys("Seigneur de l'univers")).toContain("1:2");
    expect(keys("a")).toEqual([]);
  });
});
