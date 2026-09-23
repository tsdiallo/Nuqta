import type { LearningStateV1 } from "./types";

export function createMemoryState(initial: LearningStateV1) {
  let state = structuredClone(initial);
  return {
    load: () => structuredClone(state),
    save: (next: LearningStateV1) => { state = structuredClone(next); },
    reset: (empty: LearningStateV1) => { state = structuredClone(empty); },
  };
}
