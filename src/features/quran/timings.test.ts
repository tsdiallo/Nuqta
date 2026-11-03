import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import raw from "../../../public/data/quran/index.json";
import { quranIndexSchema, RECITERS } from "./data";
import { timingsPath, wordAt, type Segment, type SurahTimings } from "./timings";

const index = quranIndexSchema.parse(raw);

describe("word timings", () => {
  it("covers every verse of every surah for every reciter, in time order", () => {
    let timed = 0;
    for (const reciter of RECITERS) for (const surah of index.surahs) {
      const timings = JSON.parse(readFileSync(`public${timingsPath(reciter.id, surah.n)}`, "utf8")) as SurahTimings;
      expect(timings).toHaveLength(surah.verses);
      for (const segments of timings) {
        for (let index = 1; index < segments.length; index += 1) expect(segments[index][1]).toBeGreaterThanOrEqual(segments[index - 1][1]);
        timed += segments.length;
      }
    }
    expect(timed).toBeGreaterThan(RECITERS.length * 77000);
  });

  it("finds the word recited at a given time", () => {
    const segments: Segment[] = [[1, 60, 610], [2, 620, 1310], [3, 1320, 2450], [2, 2500, 3000]];
    expect(wordAt(segments, 0)).toBeNull();
    expect(wordAt(segments, 100)).toBe(1);
    expect(wordAt(segments, 615)).toBeNull();
    expect(wordAt(segments, 1400)).toBe(3);
    expect(wordAt(segments, 2600)).toBe(2);
    expect(wordAt(undefined, 100)).toBeNull();
  });
});
