import type { Verse } from "./data";

// The rules marked in the imported text, with the colors of the usual tajweed mushaf
// (defined as --tj-* in globals.css, adjusted for the dark theme).
export const TAJWEED_RULES = {
  h: "Hamzat al-wasl, non prononcée",
  l: "Lam solaire, non prononcé",
  s: "Lettre muette",
  n: "Madd naturel, 2 temps",
  p: "Madd permis, 2, 4 ou 6 temps",
  o: "Madd obligatoire, 4 ou 5 temps",
  m: "Madd nécessaire, 6 temps",
  q: "Qalqala, rebond",
  g: "Ghunna, nasalisation",
  f: "Ikhfa, dissimulation",
  c: "Ikhfa shafawi, avec mim",
  i: "Iqlab, nun changé en mim",
  a: "Idgham avec ghunna",
  u: "Idgham sans ghunna",
  w: "Idgham shafawi, avec mim",
  d: "Idgham mutajanisayn",
  b: "Idgham mutaqaribayn",
} as const;

export type TajweedCode = keyof typeof TAJWEED_RULES;

// One entry per color: rules sharing a color are listed together.
export const TAJWEED_GROUPS: readonly (readonly TajweedCode[])[] = [["h", "l", "s"], ["n"], ["p"], ["o"], ["m"], ["q"], ["g"], ["f"], ["c"], ["i"], ["a"], ["u"], ["w"], ["d", "b"]];

export const tajweedGroupOf = (code: TajweedCode) => TAJWEED_GROUPS.findIndex((group) => group.includes(code));

export function isTajweedCode(code: string): code is TajweedCode {
  return Object.hasOwn(TAJWEED_RULES, code);
}

export type Segment = { text: string; rule?: TajweedCode };

// Each word of the verse cut into colored and plain pieces; joined back, they give the word.
export function tajweedSegments(verse: Pick<Verse, "words" | "tj">): Segment[][] {
  let offset = 0;
  return verse.words.map((word) => {
    const start = offset;
    const end = start + word.length;
    offset = end + 1;
    const segments: Segment[] = [];
    let cursor = start;
    for (const [from, to, code] of verse.tj) {
      if (to <= start || from >= end) continue;
      const pieceStart = Math.max(from, cursor);
      const pieceEnd = Math.min(to, end);
      if (pieceStart >= pieceEnd) continue;
      if (pieceStart > cursor) segments.push({ text: word.slice(cursor - start, pieceStart - start) });
      segments.push({ text: word.slice(pieceStart - start, pieceEnd - start), rule: isTajweedCode(code) ? code : undefined });
      cursor = pieceEnd;
    }
    if (cursor < end) segments.push({ text: word.slice(cursor - start) });
    return segments;
  });
}
