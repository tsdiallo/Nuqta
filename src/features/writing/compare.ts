// Comparison of typed Arabic with the expected text, tolerant only of what does not
// change the letters: Unicode form, tatweel, spacing, the wasla alif and (on request) vowels.

export type HarakatMode = "required" | "ignored";

// Short vowels, tanwin, shadda, sukun and the superscript (dagger) alif.
const HARAKAT = /[ً-ْٰ]/g;
const TATWEEL = /ـ/g;

export function normalizeArabic(text: string, harakat: HarakatMode): string {
  const base = text.normalize("NFC").replace(TATWEEL, "").replace(/ٱ/g, "ا").replace(/\s+/g, " ").trim();
  return harakat === "ignored" ? base.replace(HARAKAT, "") : base;
}

// One base letter with its marks; a space is its own unit.
export function graphemes(text: string): string[] {
  const segmenter = new Intl.Segmenter("ar", { granularity: "grapheme" });
  return Array.from(segmenter.segment(text), (part) => part.segment);
}

export type DiffPart = { text: string; status: "ok" | "missing" | "extra" };

// Longest-common-subsequence diff: `missing` is expected but not typed, `extra` is typed but not expected.
function lcsDiff(a: readonly string[], b: readonly string[]): { index: number; from: "a" | "b" | "both" }[] {
  const lengths = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i -= 1) {
    for (let j = b.length - 1; j >= 0; j -= 1) {
      lengths[i][j] = a[i] === b[j] ? lengths[i + 1][j + 1] + 1 : Math.max(lengths[i + 1][j], lengths[i][j + 1]);
    }
  }
  const steps: { index: number; from: "a" | "b" | "both" }[] = [];
  let i = 0;
  let j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) { steps.push({ index: i, from: "both" }); i += 1; j += 1; }
    else if (j < b.length && (i === a.length || lengths[i][j + 1] >= lengths[i + 1][j])) { steps.push({ index: j, from: "b" }); j += 1; }
    else { steps.push({ index: i, from: "a" }); i += 1; }
  }
  return steps;
}

// Letter by letter, on graphemes.
export function diffArabic(expected: string, typed: string, harakat: HarakatMode): DiffPart[] {
  const a = graphemes(normalizeArabic(expected, harakat));
  const b = graphemes(normalizeArabic(typed, harakat));
  return lcsDiff(a, b).map((step) => ({ text: step.from === "b" ? b[step.index] : a[step.index], status: step.from === "both" ? "ok" : step.from === "a" ? "missing" : "extra" }));
}

// Uthmani script as typed on a keyboard: the reading marks of the mushaf (pause signs, small
// letters, the madda sign) are not written, the Quranic sukun is the usual one, and a hamza
// written above a bare seat is the hamza letter ء.
export function normalizeQuranic(text: string, harakat: HarakatMode): string {
  const base = text.normalize("NFC").replace(TATWEEL, "").replace(/ۡ/g, "ْ").replace(/[ۖ-ۭٓ]/g, "").replace(/ٔ/g, "ء");
  return normalizeArabic(base, harakat);
}

export type WordPart = { text: string; status: "ok" | "missing" | "extra" };

// Word by word, for a verse: an expected word keeps its mushaf spelling in the result.
export function diffQuranicWords(expected: readonly string[], typed: string, harakat: HarakatMode): WordPart[] {
  const a = expected.map((word) => normalizeQuranic(word, harakat));
  const typedWords = typed.trim().split(/\s+/).filter(Boolean);
  const b = typedWords.map((word) => normalizeQuranic(word, harakat));
  return lcsDiff(a, b).map((step) => ({ text: step.from === "b" ? typedWords[step.index] : expected[step.index], status: step.from === "both" ? "ok" : step.from === "a" ? "missing" : "extra" }));
}

export function isCorrectArabic(expected: string, typed: string, harakat: HarakatMode): boolean {
  return normalizeArabic(expected, harakat) === normalizeArabic(typed, harakat);
}
