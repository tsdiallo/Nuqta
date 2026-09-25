import type { WritingItem } from "./items";

export type WritingMode = "copy" | "dictation";
export type WritingStep = { id: string; mode: WritingMode; item: WritingItem };

export const WRITING_XP = 10;
export const WRITING_SESSION_ITEMS = 4;

function shuffle<T>(values: readonly T[], random: () => number): T[] {
  const result = [...values];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const other = Math.floor(random() * (index + 1));
    [result[index], result[other]] = [result[other], result[index]];
  }
  return result;
}

// Each word is first copied from its model, then written again from dictation, in another order.
export function buildWritingSession(items: readonly WritingItem[], random: () => number = Math.random): WritingStep[] {
  const chosen = shuffle(items, random).slice(0, WRITING_SESSION_ITEMS);
  const copies = chosen.map((item) => ({ id: `copy:${item.id}`, mode: "copy" as const, item }));
  const dictations = shuffle(chosen, random).map((item) => ({ id: `dictation:${item.id}`, mode: "dictation" as const, item }));
  return [...copies, ...dictations];
}
