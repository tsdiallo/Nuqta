import type { LearningState } from "./types";

export function createMemoryState(initial: LearningState) {
  let state = structuredClone(initial);
  return {
    load: () => structuredClone(state),
    save: (next: LearningState) => { state = structuredClone(next); },
    reset: (empty: LearningState) => { state = structuredClone(empty); },
  };
}
