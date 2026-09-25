import { describe, expect, it } from "vitest";
import { parseTajweed, projectTajweed } from "./tajweed.mjs";

describe("tajweed import", () => {
  it("reads the inline rules of a marked verse", () => {
    const { plain, rules } = parseTajweed("بِسْمِ [h:1[ٱ]للَّهِ");
    expect(plain).toBe("بِسْمِ ٱللَّهِ");
    expect(rules.map(([start, end, code]) => [plain.slice(start, end), code])).toEqual([["ٱ", "h"]]);
  });

  it("projects rules onto the displayed text, widened to whole letters, without changing it", () => {
    // 1:1 in the tajweed edition (tatweel before the superscript alef) and as displayed (Tanzil).
    const marked = "بِسْمِ [h:1[ٱ]للَّهِ [h:2[ٱ][l[ل]رَّحْمَ[n[ـٰ]نِ [h:3[ٱ][l[ل]رَّح[p[ِي]مِ";
    const text = "بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ";
    const { rules, lost } = projectTajweed(marked, text);
    expect(lost).toBe(0);
    expect(rules.map(([start, end, code]) => [text.slice(start, end), code])).toEqual([["ٱ", "h"], ["ٱ", "h"], ["ل", "l"], ["مَٰ", "n"], ["ٱ", "h"], ["ل", "l"], ["حِي", "p"]]);
  });
});

describe("rules between two words", () => {
  it("colors the letters on each side of the space", () => {
    // Ikhfa of a nun sakin before qaf, across a word boundary.
    const { rules, lost } = projectTajweed("مِ[f[ن ق]َبْلِ", "مِن قَبْلِ");
    expect(lost).toBe(0);
    expect(rules.map(([start, end, code]) => ["مِن قَبْلِ".slice(start, end), code])).toEqual([["ن", "f"], ["قَ", "f"]]);
  });
});
