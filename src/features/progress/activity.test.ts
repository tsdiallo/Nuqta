import { describe, expect, it } from "vitest";
import type { ActivityState } from "@/features/storage/types";
import { addDays, dayKey, emptyActivity, getLongestStreak, getStreak, getTodayXp, MAX_FREEZES, recordActivity, resolveFreezes, XP_PER_FREEZE } from "./activity";
import { emptyLearningState } from "./model";

const at = (key: string, hour = 12) => {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, month - 1, day, hour);
};
const activity = (days: string[], extra: Partial<ActivityState> = {}): ActivityState => ({ ...emptyActivity(), days: Object.fromEntries(days.map((day) => [day, 10])), ...extra });

describe("day keys", () => {
  it("uses the local calendar day and crosses month and year boundaries", () => {
    expect(dayKey(at("2026-09-25", 0))).toBe("2026-09-25");
    expect(dayKey(at("2026-09-25", 23))).toBe("2026-09-25");
    expect(addDays("2026-09-30", 1)).toBe("2026-10-01");
    expect(addDays("2027-01-01", -1)).toBe("2026-12-31");
  });
});

describe("getStreak", () => {
  it("is zero for a new learner", () => {
    expect(getStreak(emptyActivity(), at("2026-09-25"))).toEqual({ days: 0, activeToday: false, freezes: 0 });
  });

  it("counts consecutive active days ending today", () => {
    expect(getStreak(activity(["2026-09-23", "2026-09-24", "2026-09-25"]), at("2026-09-25"))).toMatchObject({ days: 3, activeToday: true });
  });

  it("keeps yesterday's run alive until today is over", () => {
    expect(getStreak(activity(["2026-09-23", "2026-09-24"]), at("2026-09-25", 22))).toMatchObject({ days: 2, activeToday: false });
  });

  it("breaks after a missed day without freezes", () => {
    expect(getStreak(activity(["2026-09-22", "2026-09-23"]), at("2026-09-25")).days).toBe(0);
  });

  it("bridges missed days with freezes without counting them", () => {
    const streak = getStreak(activity(["2026-09-21", "2026-09-22"], { freezes: 2 }), at("2026-09-25"));
    expect(streak).toEqual({ days: 2, activeToday: false, freezes: 0 });
  });

  it("does not spend freezes on a gap it cannot bridge", () => {
    const streak = getStreak(activity(["2026-09-20"], { freezes: 2 }), at("2026-09-25"));
    expect(streak).toEqual({ days: 0, activeToday: false, freezes: 2 });
  });
});

describe("resolveFreezes", () => {
  it("records the bridged days as frozen", () => {
    const resolved = resolveFreezes(activity(["2026-09-22"], { freezes: 1 }), "2026-09-24");
    expect(resolved.frozenDays).toEqual(["2026-09-23"]);
    expect(resolved.freezes).toBe(0);
  });
});

describe("recordActivity", () => {
  it("adds XP to today and to the total, and starts a streak", () => {
    const now = at("2026-09-25");
    const next = recordActivity(recordActivity(emptyLearningState(), 12, now), 8, now);
    expect(getTodayXp(next.activity, now)).toBe(20);
    expect(next.gamification.xp).toBe(20);
    expect(getStreak(next.activity, now)).toMatchObject({ days: 1, activeToday: true });
  });

  it("counts an activity without XP for the streak", () => {
    const now = at("2026-09-25");
    expect(getStreak(recordActivity(emptyLearningState(), 0, now).activity, now).activeToday).toBe(true);
  });

  it("earns a freeze each time the total crosses the threshold, up to the maximum", () => {
    const now = at("2026-09-25");
    const state = { ...emptyLearningState(), gamification: { xp: XP_PER_FREEZE - 5, bestCombo: 0, skills: {} } };
    expect(recordActivity(state, 10, now).activity.freezes).toBe(1);
    expect(recordActivity(state, XP_PER_FREEZE * 5, now).activity.freezes).toBe(MAX_FREEZES);
  });

  it("persists the freezes spent to bridge a gap", () => {
    const state = { ...emptyLearningState(), activity: activity(["2026-09-23"], { freezes: 1 }) };
    const next = recordActivity(state, 10, at("2026-09-25"));
    expect(next.activity.frozenDays).toEqual(["2026-09-24"]);
    expect(getStreak(next.activity, at("2026-09-25")).days).toBe(2);
  });
});

describe("getLongestStreak", () => {
  it("keeps the best run even after the streak broke", () => {
    expect(getLongestStreak(activity(["2026-09-01", "2026-09-02", "2026-09-03", "2026-09-10"]))).toBe(3);
  });

  it("bridges frozen days without counting them", () => {
    expect(getLongestStreak(activity(["2026-09-01", "2026-09-03"], { frozenDays: ["2026-09-02"] }))).toBe(2);
  });

  it("is zero without activity", () => {
    expect(getLongestStreak(emptyActivity())).toBe(0);
  });
});

