import { describe, expect, it } from "vitest";
import { emptyLearningState, getNextLessonId, getUnlockedLevelIds, recordLessonCompletion, recordLevelTest } from "./model";

const levels = [
  { id: "n0", prerequis: [], unites: [{ lecons: [{ id: "l0" }] }] },
  { id: "n1", prerequis: ["n0"], unites: [{ lecons: [{ id: "l1" }] }] },
] as const;

describe("progress model", () => {
  it("unlocks only the first level for a fresh learner", () => {
    expect(getUnlockedLevelIds(emptyLearningState(), levels)).toEqual(["n0"]);
  });

  it("unlocks the next level only after a passing test", () => {
    const state = recordLevelTest(emptyLearningState(), "n0", 0.8);
    expect(getUnlockedLevelIds(state, levels)).toEqual(["n0", "n1"]);
  });

  it("selects the first incomplete lesson", () => {
    expect(getNextLessonId(emptyLearningState(), levels)).toBe("l0");
  });

  it("keeps the best lesson score and averages mastery across completions", () => {
    const first = recordLessonCompletion(emptyLearningState(), "l0", 0.9, ["lettre_b"]);
    const second = recordLessonCompletion(first, "l0", 0.5, ["lettre_b"]);
    expect(second.lessonProgress.l0).toEqual({ completed: true, score: 0.9, attempts: 2 });
    expect(second.mastery.lettre_b).toBeCloseTo(0.7);
  });
});
