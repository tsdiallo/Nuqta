import { z } from "zod";

// Full-text search over the Quran: the Arabic (Tanzil Simple Clean) and Hamidullah's French,
// both from public/data/quran/recherche.json, loaded on the first search.

export const SEARCH_PATH = "/data/quran/recherche.json";

const searchFileSchema = z.object({
  source: z.object({ name: z.string(), url: z.string(), license: z.string() }),
  checksum: z.string(),
  surahs: z.array(z.array(z.tuple([z.string(), z.string()]))).length(114),
});

export type SearchFile = z.infer<typeof searchFileSchema>;

type Entry = { surah: number; verse: number; ar: string; fr: string; arKey: string; frKey: string };
export type SearchIndex = { entries: Entry[]; source: SearchFile["source"] };

// Vowels, Quranic marks, tatweel; alif, ya and ta marbuta written in one way.
const ARABIC_MARKS = /[ؐ-ًؚ-ٰٟۖ-ۭـ]/g;
export function normalizeArabicSearch(text: string): string {
  return text.normalize("NFC").replace(ARABIC_MARKS, "").replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/\s+/g, " ").trim();
}

// Lower case, without accents or punctuation, so « prière » finds « Priere » and the reverse.
export function normalizeFrenchSearch(text: string): string {
  return text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[’'`]/g, "'").replace(/[^a-z0-9' ]+/g, " ").replace(/\s+/g, " ").trim();
}

export const isArabicQuery = (query: string) => /[؀-ۿ]/.test(query);

export function buildSearchIndex(file: SearchFile): SearchIndex {
  const entries: Entry[] = [];
  file.surahs.forEach((verses, surahIndex) => verses.forEach(([ar, fr], verseIndex) => {
    entries.push({ surah: surahIndex + 1, verse: verseIndex + 1, ar, fr, arKey: ` ${normalizeArabicSearch(ar)} `, frKey: ` ${normalizeFrenchSearch(fr)} ` });
  }));
  return { entries, source: file.source };
}

export type SearchResult = { surah: number; verse: number; ar: string; fr: string };

// Every word of the query must appear in the verse (in any order); Arabic words match
// with or without their vowels. At least 2 letters, so a search stays meaningful.
export function searchVerses(index: SearchIndex, query: string): SearchResult[] {
  const arabic = isArabicQuery(query);
  const words = (arabic ? normalizeArabicSearch(query) : normalizeFrenchSearch(query)).split(" ").filter((word) => word.length >= 2);
  if (words.length === 0) return [];
  return index.entries
    .filter((entry) => { const key = arabic ? entry.arKey : entry.frKey; return words.every((word) => key.includes(word)); })
    .map(({ surah, verse, ar, fr }) => ({ surah, verse, ar, fr }));
}

let pending: Promise<SearchIndex> | null = null;

export function loadSearchIndex(fetcher: typeof fetch = fetch): Promise<SearchIndex> {
  pending ??= fetcher(SEARCH_PATH)
    .then((response) => { if (!response.ok) throw new Error(`${response.status}`); return response.json(); })
    .then((json) => buildSearchIndex(searchFileSchema.parse(json)))
    .catch((error: unknown) => { pending = null; throw error; });
  return pending;
}
