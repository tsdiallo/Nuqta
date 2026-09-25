import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { surahDataPath, surahSchema } from "./data";
import { isTajweedCode, tajweedSegments } from "./tajweed";

const surahs = Array.from({ length: 114 }, (_, index) => surahSchema.parse(JSON.parse(readFileSync(`public${surahDataPath(index + 1)}`, "utf8"))));

describe("tajweed", () => {
  it("colors 1:1 as in a tajweed mushaf", () => {
    const [bism, allah, rahman, rahim] = tajweedSegments(surahs[0].verses[0]);
    expect(bism).toEqual([{ text: "بِسْمِ" }]);
    expect(allah[0]).toEqual({ text: "ٱ", rule: "h" });
    expect(rahman.filter((segment) => segment.rule).map((segment) => segment.rule)).toEqual(["h", "l", "n"]);
    expect(rahim.some((segment) => segment.rule === "p")).toBe(true);
  });

  it("keeps every word whole and knows every rule of the imported text", () => {
    let rules = 0;
    for (const surah of surahs) for (const verse of surah.verses) {
      const segments = tajweedSegments(verse);
      segments.forEach((pieces, index) => expect(pieces.map((piece) => piece.text).join("")).toBe(verse.words[index]));
      for (const [, , code] of verse.tj) { expect(isTajweedCode(code)).toBe(true); rules += 1; }
    }
    expect(rules).toBeGreaterThan(60000);
  });
});
