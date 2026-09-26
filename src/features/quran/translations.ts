import { z } from "zod";
import sourcesRaw from "../../../public/data/quran/traductions/index.json";
import type { Verse } from "./data";

// French translations of the meanings: Hamidullah comes with the surah files (Tanzil); the others
// from QuranEnc.com, loaded per surah, shown unchanged with their footnotes, publisher and version.
export const TRANSLATION_IDS = ["hamidullah", "maach", "noor"] as const;
export type TranslationId = (typeof TRANSLATION_IDS)[number];

export type TranslationSource = { id: TranslationId; name: string; publisher: string; version: string; source: string };

const quranEncSources = z.array(z.object({ id: z.enum(["maach", "noor"]), name: z.string(), publisher: z.string(), version: z.string(), source: z.string().url() })).parse(sourcesRaw);

export const TRANSLATIONS: readonly TranslationSource[] = [
  { id: "hamidullah", name: "Muhammad Hamidullah", publisher: "Tanzil.net (fr.hamidullah)", version: "2011", source: "https://tanzil.net/trans/" },
  ...quranEncSources,
];

export const translationById = (id: TranslationId) => TRANSLATIONS.find((translation) => translation.id === id) ?? TRANSLATIONS[0];

export type VerseTranslation = { text: string; notes: string };
export type SurahTranslation = VerseTranslation[];

const surahTranslationSchema = z.array(z.tuple([z.string().min(1), z.string()]));

export const translationPath = (id: Exclude<TranslationId, "hamidullah">, surah: number) => `/data/quran/traductions/${id}/${String(surah).padStart(3, "0")}.json`;

export async function loadTranslation(id: TranslationId, surah: number, verses: readonly Verse[], fetcher: typeof fetch = fetch): Promise<SurahTranslation | null> {
  if (id === "hamidullah") return verses.map((verse) => ({ text: verse.fr, notes: "" }));
  try {
    const response = await fetcher(translationPath(id, surah));
    if (!response.ok) return null;
    return surahTranslationSchema.parse(await response.json()).map(([text, notes]) => ({ text, notes }));
  } catch {
    return null;
  }
}
