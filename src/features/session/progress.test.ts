import { describe, expect, it } from "vitest";
import { canRetry, createSessionProgress, FAST_BONUS_XP, recordSessionAnswer } from "./progress";

describe("session progress", () => {
  it("awards ten XP on first success and four on retry", () => {
    let progress = createSessionProgress(2);
    progress = recordSessionAnswer(progress, { stepId: "a", skill: "listen", correct: true, retry: false });
    progress = recordSessionAnswer(progress, { stepId: "b", skill: "trace", correct: true, retry: true });
    expect(progress).toMatchObject({ answered: 2, correct: 2, combo: 2, bestCombo: 2, xp: 14 });
  });

  it("resets combo on error and tracks skill attempts", () => {
    let progress = createSessionProgress(3);
    progress = recordSessionAnswer(progress, { stepId: "a", skill: "listen", correct: true, retry: false });
    progress = recordSessionAnswer(progress, { stepId: "b", skill: "listen", correct: false, retry: false });
    expect(progress).toMatchObject({ answered: 2, correct: 1, combo: 0, bestCombo: 1, xp: 10, skills: { listen: { correct: 1, total: 2 } } });
  });

  it("allows at most two retries after an initial failure", () => {
    let progress = createSessionProgress(1);
    progress = recordSessionAnswer(progress, { stepId: "a", skill: "form", correct: false, retry: false });
    expect(canRetry("a", progress)).toBe(true);
    progress = recordSessionAnswer(progress, { stepId: "a", skill: "form", correct: false, retry: true });
    expect(canRetry("a", progress)).toBe(true);
    progress = recordSessionAnswer(progress, { stepId: "a", skill: "form", correct: false, retry: true });
    expect(canRetry("a", progress)).toBe(false);
  });

  it("does not score discovery steps", () => {
    const progress = recordSessionAnswer(createSessionProgress(1), { stepId: "discover", correct: true, retry: false, scored: false });
    expect(progress).toEqual(createSessionProgress(1));
  });

  it("adds a bonus for a fast first-try success only", () => {
    let progress = createSessionProgress(4);
    progress = recordSessionAnswer(progress, { stepId: "a", correct: true, retry: false, fast: true });
    progress = recordSessionAnswer(progress, { stepId: "b", correct: true, retry: true, fast: true });
    progress = recordSessionAnswer(progress, { stepId: "c", correct: false, retry: false, fast: true });
    progress = recordSessionAnswer(progress, { stepId: "d", correct: true, retry: false, fast: false });
    expect(progress).toMatchObject({ xp: 10 + FAST_BONUS_XP + 4 + 0 + 10, fastAnswers: 1 });
  });
});
