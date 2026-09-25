import type { Letter } from "@/features/curriculum/schema";
import type { LearningState } from "@/features/storage/types";

export const PRACTICE_LETTER_COUNT = 3;

// Letters the learner has already practiced, weakest first; ties keep curriculum order.
export function selectPracticeLetters(state: LearningState, letters: readonly Letter[], count = PRACTICE_LETTER_COUNT): Letter[] {
  const seen = new Set<string>();
  const practiced = letters.filter((letter) => {
    if (seen.has(letter.id) || state.mastery[letter.id] === undefined) return false;
    seen.add(letter.id);
    return true;
  });
  return practiced
    .map((letter, index) => ({ letter, index }))
    .sort((a, b) => state.mastery[a.letter.id] - state.mastery[b.letter.id] || a.index - b.index)
    .slice(0, count)
    .map(({ letter }) => letter);
}
