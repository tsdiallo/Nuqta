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
  hizb: z.array(z.object({ hizb: z.number().int(), surah: z.number().int(), verse: z.number().int() })).length(60),
  pages: z.array(z.object({ page: z.number().int(), surah: z.number().int(), verse: z.number().int() })).length(604),
});

// Tajweed rules as [start, end, code] on the verse text (its words joined by spaces).
export const tajweedRuleSchema = z.tuple([z.number().int().nonnegative(), z.number().int().positive(), z.string().length(1)]);
export const verseSchema = z.object({ n: z.number().int().positive(), juz: z.number().int(), hizb: z.number().int(), rub: z.number().int(), page: z.number().int(), words: z.array(z.string().min(1)).min(1), fr: z.string(), tj: z.array(tajweedRuleSchema).default([]) });
export const surahSchema = z.object({ source: z.record(z.string(), z.string()), n: z.number().int(), ar: z.string(), bismillah: z.string().nullable(), verses: z.array(verseSchema).min(1) });

export type SurahSummary = z.infer<typeof surahSummarySchema>;
export type QuranIndex = z.infer<typeof quranIndexSchema>;
export type Verse = z.infer<typeof verseSchema>;
export type Surah = z.infer<typeof surahSchema>;

const pad = (value: number) => String(value).padStart(3, "0");

export const surahDataPath = (surah: number) => `/data/quran/sourates/${pad(surah)}.json`;
export const verseText = (verse: Verse) => verse.words.join(" ");
// Reciters, one file per verse (Hafs ʿan ʿAsim): everyayah.com, except Al-Sudais (Quran.com).
// `audioBase` is the directory holding the <sss><vvv>.mp3 files.
const EVERYAYAH = "https://everyayah.com/data";
export const RECITERS = [
  { id: "alafasy", name: "Mishary Rashid Alafasy", audioBase: `${EVERYAYAH}/Alafasy_128kbps`, note: "Voix claire et posée" },
  { id: "husary", name: "Mahmoud Khalil Al-Husary", audioBase: `${EVERYAYAH}/Husary_128kbps`, note: "Lente et très articulée, idéale pour apprendre" },
  { id: "abdulbasit", name: "Abdul Basit Abdus Samad", audioBase: `${EVERYAYAH}/Abdul_Basit_Murattal_192kbps`, note: "Murattal, voix ample" },
  { id: "minshawi", name: "Mohamed Siddiq Al-Minshawi", audioBase: `${EVERYAYAH}/Minshawy_Murattal_128kbps`, note: "Murattal, très mélodieux" },
  { id: "sudais", name: "Abdul Rahman Al-Sudais", audioBase: "https://verses.quran.com/Sudais/mp3", note: "Imam de La Mecque, récitation rapide et puissante" },
] as const;
export type ReciterId = (typeof RECITERS)[number]["id"];
export const reciterById = (id: ReciterId) => RECITERS.find((reciter) => reciter.id === id) ?? RECITERS[0];
export const verseAudioUrl = (surah: number, verse: number, reciter: ReciterId = "alafasy") => `${reciterById(reciter).audioBase}/${pad(surah)}${pad(verse)}.mp3`;
// Word by word recitation from Quran.com; word numbers follow the grouping of the imported words.
export const wordAudioUrl = (surah: number, verse: number, word: number) => `https://audio.qurancdn.com/wbw/${pad(surah)}_${pad(verse)}_${pad(word)}.mp3`;

// A reference typed by the learner: « 2:255 », « 2.255 », « 2 255 » or just « 36 ».
export function parseVerseReference(input: string, surahs: readonly { n: number; verses: number }[]): { surah: number; verse: number } | null {
  const match = input.trim().match(/^(\d{1,3})(?:\s*[:.\s]\s*(\d{1,3}))?$/);
  if (!match) return null;
  const surah = surahs[Number(match[1]) - 1];
  const verse = match[2] ? Number(match[2]) : 1;
  if (!surah || verse < 1 || verse > surah.verses) return null;
  return { surah: surah.n, verse };
}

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
