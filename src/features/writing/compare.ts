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

// Longest-common-subsequence diff on graphemes: `missing` is expected but not typed,
// `extra` is typed but not expected.
export function diffArabic(expected: string, typed: string, harakat: HarakatMode): DiffPart[] {
  const a = graphemes(normalizeArabic(expected, harakat));
  const b = graphemes(normalizeArabic(typed, harakat));
  const lengths = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i -= 1) {
    for (let j = b.length - 1; j >= 0; j -= 1) {
      lengths[i][j] = a[i] === b[j] ? lengths[i + 1][j + 1] + 1 : Math.max(lengths[i + 1][j], lengths[i][j + 1]);
    }
  }
  const parts: DiffPart[] = [];
  let i = 0;
  let j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) { parts.push({ text: a[i], status: "ok" }); i += 1; j += 1; }
    else if (j < b.length && (i === a.length || lengths[i][j + 1] >= lengths[i + 1][j])) { parts.push({ text: b[j], status: "extra" }); j += 1; }
    else { parts.push({ text: a[i], status: "missing" }); i += 1; }
  }
  return parts;
}

export function isCorrectArabic(expected: string, typed: string, harakat: HarakatMode): boolean {
  return normalizeArabic(expected, harakat) === normalizeArabic(typed, harakat);
}
