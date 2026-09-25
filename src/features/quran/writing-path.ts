import type { SurahSummary } from "./data";

// As in Quran schools: Al-Fatiha first, then from the last and shortest surahs back to Al-Baqarah.
export const WRITING_ORDER: readonly number[] = [1, ...Array.from({ length: 113 }, (_, index) => 114 - index)];

export type WritingStep = { surah: SurahSummary; written: number; done: boolean };

export function writingPath(surahs: readonly SurahSummary[], written: readonly string[]): WritingStep[] {
  const count = new Map<number, number>();
  for (const key of new Set(written)) {
    const surah = Number(key.split(":")[0]);
    count.set(surah, (count.get(surah) ?? 0) + 1);
  }
  return WRITING_ORDER.map((n) => {
    const surah = surahs[n - 1];
    const done = Math.min(count.get(n) ?? 0, surah.verses);
    return { surah, written: done, done: done === surah.verses };
  });
}

// The first verse of the surah not written yet, or null once all are.
export function nextVerseToWrite(surah: number, verseCount: number, written: readonly string[]): number | null {
  const set = new Set(written);
  for (let verse = 1; verse <= verseCount; verse += 1) if (!set.has(`${surah}:${verse}`)) return verse;
  return null;
}
