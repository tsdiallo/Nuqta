import { describe, expect, it } from "vitest";
import { distractorTiles, wordTiles } from "./assembly";

describe("wordTiles", () => {
  it("keeps each letter with its vowel marks", () => {
    expect(wordTiles("بَابٌ")).toEqual(["بَ", "ا", "بٌ"]);
    expect(wordTiles(" تَمْرٌ ")).toEqual(["تَ", "مْ", "رٌ"]);
  });

  it("round-trips to the same word", () => {
    const word = "ثَوْبٌ".normalize("NFC");
    expect(wordTiles(word).join("")).toBe(word);
  });
});

describe("distractorTiles", () => {
  it("never repeats a real tile", () => {
    expect(distractorTiles(["بَ", "ا"], ["ا", "ت", "ث"], 1)).toEqual(["ت"]);
    expect(distractorTiles(["بَ"], ["ت", "ت", "ث"], 2)).toEqual(["ت", "ث"]);
  });
});
