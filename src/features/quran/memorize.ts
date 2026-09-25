import { graphemes } from "@/features/writing/compare";

// Progressive masking for memorization, from the full text to none of it.
export const MASK_LEVELS = ["Texte complet", "Un mot sur deux", "Premières lettres", "Tout masqué"] as const;
export type MaskLevel = 0 | 1 | 2 | 3;

export function nextMaskLevel(level: MaskLevel): MaskLevel {
  return ((level + 1) % MASK_LEVELS.length) as MaskLevel;
}

// What is shown of a word: all of it, only its first letter (with its vowels), or nothing.
export function maskWord(word: string, index: number, level: MaskLevel): { shown: string; hidden: string } {
  if (level === 0 || (level === 1 && index % 2 === 0)) return { shown: word, hidden: "" };
  if (level === 2) {
    const [first = "", ...rest] = graphemes(word);
    return { shown: first, hidden: rest.join("") };
  }
  return { shown: "", hidden: word };
}
