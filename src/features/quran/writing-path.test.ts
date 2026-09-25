import { describe, expect, it } from "vitest";
import raw from "../../../public/data/quran/index.json";
import { quranIndexSchema } from "./data";
import { nextVerseToWrite, WRITING_ORDER, writingPath } from "./writing-path";

const { surahs } = quranIndexSchema.parse(raw);

describe("writing path", () => {
  it("covers the 114 surahs once, Al-Fatiha then An-Nas back to Al-Baqarah", () => {
    expect(WRITING_ORDER.slice(0, 4)).toEqual([1, 114, 113, 112]);
    expect(WRITING_ORDER.at(-1)).toBe(2);
    expect(new Set(WRITING_ORDER).size).toBe(114);
  });

  it("counts the verses written in each surah", () => {
    const path = writingPath(surahs, ["114:1", "114:2", "1:1", "1:1"]);
    expect(path[0]).toMatchObject({ written: 1, done: false });
    expect(path[1]).toMatchObject({ written: 2, done: false });
    const nas = writingPath(surahs, ["114:1", "114:2", "114:3", "114:4", "114:5", "114:6"])[1];
    expect(nas).toMatchObject({ written: 6, done: true });
  });

  it("resumes at the first verse not written yet", () => {
    expect(nextVerseToWrite(114, 6, ["114:1", "114:3"])).toBe(2);
    expect(nextVerseToWrite(114, 2, ["114:1", "114:2"])).toBeNull();
  });
});
