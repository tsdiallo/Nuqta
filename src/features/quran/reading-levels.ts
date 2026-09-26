import { PASS_THRESHOLD } from "@/features/progress/model";
import type { QuranState } from "@/features/storage/types";

// Two levels after the alphabet, made of surahs to practise with the Quran exercises:
// Al-Fatiha and the short surahs first, as in Quran school, then the rest of Juz ʿAmma.
export const READING_LEVELS = [
  { id: "lire-versets", title: "Lire des versets", text: "Al-Fatiha et les sourates courtes : verset suivant, mots dans l’ordre, règles de tajwid.", surahs: [1, ...Array.from({ length: 12 }, (_, index) => 114 - index)] },
  { id: "lire-coran", title: "Lire le Coran", text: "Le reste de Juz ʿAmma, de At-Takathur à An-Naba.", surahs: Array.from({ length: 25 }, (_, index) => 102 - index) },
] as const;

export type ReadingStage = { surah: number; best: number; sessions: number; passed: boolean };

export function readingStages(surahs: readonly number[], practice: QuranState["practice"]): ReadingStage[] {
  return surahs.map((surah) => {
    const entry = practice[surah];
    return { surah, best: entry?.best ?? 0, sessions: entry?.sessions ?? 0, passed: (entry?.best ?? 0) >= PASS_THRESHOLD };
  });
}
