import { describe, expect, it } from "vitest";
import { shuffle, uniqueNormalized } from "./random";

describe("session randomization", () => {
  it("shuffles deterministically without mutating the input", () => {
    const original = ["ا", "ب", "ت", "ث"];
    const source = [0.8, 0.1, 0.6, 0.2];
    let index = 0;

    const shuffled = shuffle(original, () => source[index++ % source.length]);

    expect(shuffled).toEqual(["ت", "ب", "ا", "ث"]);
    expect(original).toEqual(["ا", "ب", "ت", "ث"]);
  });

  it("always preserves the exact item multiset", () => {
    for (let seed = 1; seed <= 20; seed += 1) {
      let state = seed;
      const random = () => ((state = (state * 1664525 + 1013904223) >>> 0) / 2 ** 32);
      expect(shuffle([1, 2, 3, 4, 5], random).sort()).toEqual([1, 2, 3, 4, 5]);
    }
  });

  it("removes blank, whitespace, and NFC-equivalent choices", () => {
    expect(uniqueNormalized([" ب ", "ب", "", "ب\u0651", "ب\u0651"])).toEqual(["ب", "بّ"]);
  });
});
