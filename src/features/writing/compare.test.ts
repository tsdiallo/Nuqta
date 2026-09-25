import { describe, expect, it } from "vitest";
import { diffArabic, diffQuranicWords, graphemes, isCorrectArabic, normalizeArabic, normalizeQuranic } from "./compare";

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

describe("Quranic text", () => {
  it("drops the reading marks of the mushaf and keeps the letters", () => {
    // Words of 2:2, 2:181 and 1:4 as imported from Tanzil.
    expect(normalizeQuranic("ٱلْكِتَٰبُ", "ignored")).toBe("الكتب");
    expect(normalizeQuranic("بَدَّلَهُۥ", "ignored")).toBe("بدله");
    expect(normalizeQuranic("مَٰلِكِ", "required")).toBe("مَٰلِكِ");
    expect(normalizeQuranic("فَمَنۢ", "ignored")).toBe("فمن");
  });

  it("reads a hamza above a bare seat as the hamza letter", () => {
    expect(normalizeQuranic("يَسْـَٔلُونَ", "ignored")).toBe("يسءلون");
  });

  it("corrects a verse word by word, keeping the mushaf spelling of expected words", () => {
    const expected = ["ٱلْحَمْدُ", "لِلَّهِ", "رَبِّ", "ٱلْعَٰلَمِينَ"];
    expect(diffQuranicWords(expected, "الحمد لله رب العلمين", "ignored").every((part) => part.status === "ok")).toBe(true);
    expect(diffQuranicWords(expected, "الحمد لله ربي العلمين", "ignored")).toEqual([
      { text: "ٱلْحَمْدُ", status: "ok" },
      { text: "لِلَّهِ", status: "ok" },
      { text: "ربي", status: "extra" },
      { text: "رَبِّ", status: "missing" },
      { text: "ٱلْعَٰلَمِينَ", status: "ok" },
    ]);
  });
});
