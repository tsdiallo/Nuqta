import { describe, expect, it } from "vitest";
import { diffArabic, graphemes, isCorrectArabic, normalizeArabic } from "./compare";

describe("normalizeArabic", () => {
  it("ignores Unicode form, tatweel, extra spaces and the wasla alif", () => {
    expect(normalizeArabic("  بـاب  ", "required")).toBe("باب");
    expect(normalizeArabic("ٱلْحَمْدُ", "required")).toBe("الْحَمْدُ");
    expect(normalizeArabic("قُلْ   هُوَ", "required")).toBe("قُلْ هُوَ");
  });

  it("drops vowels, shadda, sukun and tanwin only when they are ignored", () => {
    expect(normalizeArabic("مُحَمَّدٌ", "ignored")).toBe("محمد");
    expect(normalizeArabic("مُحَمَّدٌ", "required")).toBe("مُحَمَّدٌ".normalize("NFC"));
  });
});

describe("isCorrectArabic", () => {
  it("accepts a word typed without vowels when vowels are not required", () => {
    expect(isCorrectArabic("بَاب", "باب", "ignored")).toBe(true);
    expect(isCorrectArabic("بَاب", "باب", "required")).toBe(false);
  });

  it("accepts shadda and vowel typed in either order", () => {
    const shaddaFirst = "مَّ";
    const vowelFirst = "مَّ";
    expect(isCorrectArabic(shaddaFirst, vowelFirst, "required")).toBe(true);
  });

  it("never confuses distinct letters, hamza forms included", () => {
    expect(isCorrectArabic("أَنَا", "انا", "ignored")).toBe(false);
    expect(isCorrectArabic("سَيْف", "صيف", "ignored")).toBe(false);
  });
});

describe("diffArabic", () => {
  it("keeps each letter with its marks", () => {
    expect(graphemes("بَاب")).toEqual(["بَ", "ا", "ب"]);
  });

  it("marks missing and extra letters", () => {
    expect(diffArabic("باب", "باب", "ignored").every((part) => part.status === "ok")).toBe(true);
    expect(diffArabic("باب", "با", "ignored")).toEqual([{ text: "ب", status: "ok" }, { text: "ا", status: "ok" }, { text: "ب", status: "missing" }]);
    expect(diffArabic("باب", "بات", "ignored").map((part) => part.status).sort()).toEqual(["extra", "missing", "ok", "ok"]);
  });
});
