import { describe, expect, it } from "vitest";
import type { SrsCard } from "@/features/srs/model";
import { BADGES, computeBadges, earnedBadgeIds } from "./badges";
import { emptyLearningState } from "./model";

const byId = (state: ReturnType<typeof emptyLearningState>) => Object.fromEntries(computeBadges(state).map((badge) => [badge.id, badge]));

describe("badges", () => {
  it("have unique ids and positive targets", () => {
    expect(new Set(BADGES.map((badge) => badge.id)).size).toBe(BADGES.length);
    expect(BADGES.every((badge) => badge.target > 0)).toBe(true);
  });

  it("are all locked, at zero, for a new learner", () => {
    const badges = computeBadges(emptyLearningState());
    expect(badges.every((badge) => !badge.earned && badge.current === 0)).toBe(true);
  });

  it("are earned from the saved progress and cap the progress at the target", () => {
    const state = emptyLearningState();
    state.lessonProgress = { l1: { completed: true, score: 1, attempts: 1 }, l2: { completed: true, score: 0.7, attempts: 2 }, l3: { completed: false, score: 0.4, attempts: 1 } };
    state.levelTests = { n0: { bestScore: 0.9, passed: true }, n1: { bestScore: 0.5, passed: false } };
    state.gamification = { xp: 400, bestCombo: 12, skills: { trace: { correct: 30, total: 35 }, listen: { correct: 4, total: 6 } } };
    state.activity = { days: { "2026-09-01": 35, "2026-09-02": 10, "2026-09-03": 10 }, frozenDays: [], freezes: 0 };
    state.srsCards = { a: { reps: 12 } as SrsCard, b: { reps: 9 } as SrsCard };
    const badges = byId(state);

    expect(badges["first-lesson"]).toMatchObject({ earned: true, current: 1 });
    expect(badges["ten-lessons"]).toMatchObject({ earned: false, current: 2 });
    expect(badges["perfect-lesson"].earned).toBe(true);
    expect(badges["streak-3"].earned).toBe(true);
    expect(badges["streak-7"]).toMatchObject({ earned: false, current: 3 });
    expect(badges["daily-goal-30"].earned).toBe(true);
    expect(badges["combo-10"]).toMatchObject({ earned: true, current: 10 });
    expect(badges.tracer.earned).toBe(true);
    expect(badges.listener).toMatchObject({ earned: false, current: 4 });
    expect(badges.reviewer.earned).toBe(true);
    expect(badges["first-crown"].earned).toBe(true);
    expect(badges["five-crowns"]).toMatchObject({ earned: false, current: 1 });
  });

  it("lists earned ids", () => {
    const state = emptyLearningState();
    state.lessonProgress = { l1: { completed: true, score: 0.5, attempts: 1 } };
    expect(earnedBadgeIds(state)).toEqual(["first-lesson"]);
  });
});
