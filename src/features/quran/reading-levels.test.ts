import { describe, expect, it } from "vitest";
import { READING_LEVELS, readingStages } from "./reading-levels";

describe("reading levels", () => {
  it("covers Al-Fatiha and all of Juz ʿAmma once, short surahs first", () => {
    const all = READING_LEVELS.flatMap((level) => level.surahs);
    expect(all[0]).toBe(1);
    expect(READING_LEVELS[0].surahs.slice(1, 3)).toEqual([114, 113]);
    expect([...all].sort((a, b) => a - b)).toEqual([1, ...Array.from({ length: 37 }, (_, index) => 78 + index)]);
  });

  it("marks a stage passed from 80 %", () => {
    expect(readingStages([112, 113, 114], { 112: { best: 0.8, sessions: 1 }, 113: { best: 0.75, sessions: 3 } })).toEqual([
      { surah: 112, best: 0.8, sessions: 1, passed: true },
      { surah: 113, best: 0.75, sessions: 3, passed: false },
      { surah: 114, best: 0, sessions: 0, passed: false },
    ]);
  });
});
