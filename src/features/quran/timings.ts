import { z } from "zod";
import type { ReciterId } from "./data";

// Word timings of a recitation, imported by scripts/import-timings.mjs from Quran.com: for each
// verse, [word, start, end] in time order (word from 1, times in ms). A reciter may repeat words.
export type Segment = [word: number, start: number, end: number];
export type SurahTimings = Segment[][];

const timingsSchema = z.array(z.array(z.tuple([z.number().int().positive(), z.number().nonnegative(), z.number().positive()])));

export const timingsPath = (reciter: ReciterId, surah: number) => `/data/quran/timings/${reciter}/${String(surah).padStart(3, "0")}.json`;

export async function loadTimings(reciter: ReciterId, surah: number, fetcher: typeof fetch = fetch): Promise<SurahTimings | null> {
  try {
    const response = await fetcher(timingsPath(reciter, surah));
    return response.ok ? timingsSchema.parse(await response.json()) : null;
  } catch {
    return null;
  }
}

// The word being recited at `ms`, or null between words.
export function wordAt(segments: readonly Segment[] | undefined, ms: number): number | null {
  if (!segments) return null;
  for (const [word, start, end] of segments) {
    if (ms < start) return null;
    if (ms < end) return word;
  }
  return null;
}
