import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { surahSchema, verseText, type Surah } from "./data";
import { buildQuranSession, isOrderCorrect, nextVerseExercises, orderExercises, tajweedExercises } from "./exercises";
import { tajweedGroupOf } from "./tajweed";

const surah = (n: number): Surah => surahSchema.parse(JSON.parse(readFileSync(join(process.cwd(), `public/data/quran/sourates/${String(n).padStart(3, "0")}.json`), "utf8")));
function seeded(seed = 7) {
  let state = seed;
  return () => { state = (state * 1664525 + 1013904223) % 2 ** 32; return state / 2 ** 32; };
}

describe("Quran exercises", () => {
  it("asks for the next verse among verses of the same surah, from the imported text", () => {
    const fatiha = surah(1);
    const exercises = nextVerseExercises(fatiha, seeded());
    expect(exercises).toHaveLength(6);
    for (const exercise of exercises) {
      expect(exercise.prompt).toBe(verseText(fatiha.verses[exercise.verse - 1]));
      expect(exercise.options).toHaveLength(3);
      expect(exercise.options.map((option) => option.verse)).toContain(exercise.verse + 1);
      for (const option of exercise.options) expect(option.text).toBe(verseText(fatiha.verses[option.verse - 1]));
    }
    expect(nextVerseExercises({ ...fatiha, verses: fatiha.verses.slice(0, 2) }, seeded())).toEqual([]);
  });

  it("shuffles the words of short verses, never in order, and checks the answer", () => {
    const ikhlas = surah(112);
    const exercises = orderExercises(ikhlas, seeded());
    expect(exercises.length).toBeGreaterThan(0);
    for (const exercise of exercises) {
      expect(exercise.words).toEqual(ikhlas.verses[exercise.verse - 1].words);
      expect([...exercise.shuffled].sort()).toEqual(exercise.words.map((_, index) => index));
      expect(isOrderCorrect(exercise, exercise.shuffled)).toBe(false);
      expect(isOrderCorrect(exercise, exercise.words.map((_, index) => index))).toBe(true);
    }
  });

  it("asks for a rule marked on the text, among rules of other colors", () => {
    const exercises = tajweedExercises(surah(1), seeded());
    expect(exercises.length).toBeGreaterThan(0);
    for (const exercise of exercises) {
      expect(exercise.segments[exercise.target.word][exercise.target.segment].rule).toBe(exercise.answer);
      expect(exercise.options).toContain(exercise.answer);
      expect(new Set(exercise.options.map(tajweedGroupOf)).size).toBe(4);
    }
  });

  it("mixes the three kinds in a session of eight", () => {
    const session = buildQuranSession(surah(1), seeded());
    expect(session).toHaveLength(8);
    expect(new Set(session.map((exercise) => exercise.kind))).toEqual(new Set(["next", "order", "tajweed"]));
    expect(buildQuranSession(surah(108), seeded()).length).toBeGreaterThanOrEqual(3);
  });

  it("gives a full session for every surah of the reading levels", () => {
    for (const n of [1, ...Array.from({ length: 37 }, (_, index) => 78 + index)]) expect(buildQuranSession(surah(n), seeded(n)).length, `surah ${n}`).toBeGreaterThanOrEqual(6);
  });
});
