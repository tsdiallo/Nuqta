import { describe, expect, it } from "vitest";
import { createLearningRepository } from "./repository";

describe("learning repository", () => {
  it("falls back to memory when IndexedDB rejects", async () => {
    const repo = createLearningRepository({
      get: async () => { throw new Error("denied"); },
      set: async () => { throw new Error("denied"); },
      del: async () => { throw new Error("denied"); },
    });

    const result = await repo.load();

    expect(result.mode).toBe("temporary");
    expect(result.state.version).toBe(2);
  });

  it("round-trips a saved state", async () => {
    const data = new Map<string, unknown>();
    const repo = createLearningRepository({
      get: async (key) => data.get(key),
      set: async (key, value) => { data.set(key, value); },
      del: async (key) => { data.delete(key); },
    });
    const initial = (await repo.load()).state;
    initial.mastery.lettre_b = 0.7;
    await repo.save(initial);

    expect((await repo.load()).state.mastery.lettre_b).toBe(0.7);
    expect((await repo.load()).state.version).toBe(2);
  });

  it("migrates a version-1 snapshot without losing progress", async () => {
    const legacy = {
      version: 1,
      startedAt: "2026-01-01T00:00:00.000Z",
      lessonProgress: { n0u1l1: { completed: true, score: 0.75, attempts: 2 } },
      levelTests: { n0: { bestScore: 0.9, passed: true } },
      mastery: { lettre_b: 0.8 },
      srsCards: {},
      preferences: { weeklyGoal: 4, motion: "reduced" },
    };
    const repo = createLearningRepository({
      get: async () => legacy,
      set: async () => undefined,
      del: async () => undefined,
    });

    const loaded = await repo.load();

    expect(loaded.state).toMatchObject({
      version: 2,
      lessonProgress: legacy.lessonProgress,
      levelTests: legacy.levelTests,
      mastery: legacy.mastery,
      preferences: legacy.preferences,
      profile: { firstName: null, onboardingSeen: false },
      gamification: { xp: 0, bestCombo: 0, skills: {} },
    });
  });

  it("round-trips a complete version-2 profile and gamification state", async () => {
    const data = new Map<string, unknown>();
    const repo = createLearningRepository({
      get: async (key) => data.get(key),
      set: async (key, value) => { data.set(key, value); },
      del: async (key) => { data.delete(key); },
    });
    const state = (await repo.load()).state;
    state.profile = { firstName: "Aïcha", onboardingSeen: true };
    state.gamification = { xp: 120, bestCombo: 7, skills: { trace: { correct: 3, total: 4 } } };

    await repo.save(state);

    expect((await repo.load()).state).toMatchObject({ profile: state.profile, gamification: state.gamification });
  });

  it("quarantines malformed versioned snapshots", async () => {
    const repo = createLearningRepository({ get: async () => ({ version: 1, lessonProgress: "broken" }), set: async () => {}, del: async () => {} });
    const loaded = await repo.load();
    expect(loaded.state.version).toBe(2);
    expect(loaded.state.lessonProgress).toEqual({});
    expect(loaded.state.preferences).toEqual({ weeklyGoal: 3, motion: "system" });
  });
});
