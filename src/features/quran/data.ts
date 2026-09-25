import { z } from "zod";

// The Quran is imported verbatim by scripts/import-quran.mjs (Tanzil text, Hamidullah translation);
// these files are data only and are never edited by hand.
export const SURAH_COUNT = 114;
export const VERSE_COUNT = 6236;

export const surahSummarySchema = z.object({ n: z.number().int(), ar: z.string(), name: z.string(), fr: z.string(), verses: z.number().int().positive(), place: z.enum(["makkah", "madinah"]), juz: z.number().int() });
export const quranIndexSchema = z.object({
  sources: z.record(z.string(), z.record(z.string(), z.string())),
  checksum: z.string(),
  surahs: z.array(surahSummarySchema).length(SURAH_COUNT),
  juz: z.array(z.object({ juz: z.number().int(), surah: z.number().int(), verse: z.number().int() })).length(30),
});

// Tajweed rules as [start, end, code] on the verse text (its words joined by spaces).
export const tajweedRuleSchema = z.tuple([z.number().int().nonnegative(), z.number().int().positive(), z.string().length(1)]);
export const verseSchema = z.object({ n: z.number().int().positive(), juz: z.number().int(), hizb: z.number().int(), words: z.array(z.string().min(1)).min(1), fr: z.string(), tj: z.array(tajweedRuleSchema).default([]) });
export const surahSchema = z.object({ source: z.record(z.string(), z.string()), n: z.number().int(), ar: z.string(), bismillah: z.string().nullable(), verses: z.array(verseSchema).min(1) });

export type SurahSummary = z.infer<typeof surahSummarySchema>;
export type QuranIndex = z.infer<typeof quranIndexSchema>;
export type Verse = z.infer<typeof verseSchema>;
export type Surah = z.infer<typeof surahSchema>;

const pad = (value: number) => String(value).padStart(3, "0");

export const surahDataPath = (surah: number) => `/data/quran/sourates/${pad(surah)}.json`;
export const verseText = (verse: Verse) => verse.words.join(" ");
// Mishary Rashid Alafasy, one file per verse.
export const verseAudioUrl = (surah: number, verse: number) => `https://everyayah.com/data/Alafasy_128kbps/${pad(surah)}${pad(verse)}.mp3`;
// Word by word recitation from Quran.com; word numbers follow the grouping of the imported words.
export const wordAudioUrl = (surah: number, verse: number, word: number) => `https://audio.qurancdn.com/wbw/${pad(surah)}_${pad(verse)}_${pad(word)}.mp3`;

export function isSurahNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 1 && value <= SURAH_COUNT;
}

export async function loadSurah(surah: number, fetcher: typeof fetch = fetch): Promise<Surah> {
  const response = await fetcher(surahDataPath(surah));
  if (!response.ok) throw new Error(`Sourate ${surah} indisponible`);
  return surahSchema.parse(await response.json());
}

// Arabic-Indic digits for verse numbers, as printed in a mushaf.
export function toArabicDigits(value: number): string {
  return String(value).replace(/\d/g, (digit) => String.fromCharCode(0x0660 + Number(digit)));
}
