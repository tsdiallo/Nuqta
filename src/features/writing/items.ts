import type { Level } from "@/features/curriculum/schema";
import type { LearningState } from "@/features/storage/types";
import { normalizeArabic } from "./compare";

// A vocalized word or phrase already validated in the curriculum, to copy or write from dictation.
export type WritingItem = { id: string; ar: string; hint: string; lessonId: string };

// Letter examples and reading exercises, in curriculum order, without duplicates.
export function collectWritingItems(levels: readonly Level[]): WritingItem[] {
  const items: WritingItem[] = [];
  const seen = new Set<string>();
  const add = (item: WritingItem) => {
    const key = normalizeArabic(item.ar, "required");
    if (!key || seen.has(key)) return;
    seen.add(key);
    items.push(item);
  };
  for (const level of levels) for (const unit of level.unites) for (const lesson of unit.lecons) {
    for (const letter of lesson.lettres) letter.exemples.forEach((example, index) => add({ id: `${letter.id}:exemple:${index}`, ar: example.ar, hint: example.fr, lessonId: lesson.id }));
    for (const exercise of lesson.exercices) {
      // Verses are written on « Apprendre à écrire le Coran », with the mushaf spelling.
      if (exercise.type === "lecture" && exercise.arabe && !exercise.coran) add({ id: exercise.id, ar: exercise.arabe, hint: typeof exercise.reponse === "string" ? exercise.reponse : "", lessonId: lesson.id });
    }
  }
  return items;
}

export const MIN_ITEMS = 4;

// Only what the learner has already studied; a new learner starts with the first lesson that
// offers enough words, so the page is never empty.
export function availableWritingItems(items: readonly WritingItem[], state: LearningState): WritingItem[] {
  const studied = items.filter((item) => state.lessonProgress[item.lessonId]?.completed);
  if (studied.length >= MIN_ITEMS) return studied;
  const counts = new Map<string, number>();
  for (const item of items) counts.set(item.lessonId, (counts.get(item.lessonId) ?? 0) + 1);
  const first = items.find((item) => (counts.get(item.lessonId) ?? 0) >= MIN_ITEMS)?.lessonId;
  const starter = items.filter((item) => item.lessonId === first);
  return [...studied, ...starter.filter((item) => !studied.includes(item))];
}
