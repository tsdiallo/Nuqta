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
    expect(result.state.version).toBe(1);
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
  });

  it("quarantines malformed versioned snapshots", async () => {
    const repo = createLearningRepository({ get: async () => ({ version: 1, lessonProgress: "broken" }), set: async () => {}, del: async () => {} });
    const loaded = await repo.load();
    expect(loaded.state.lessonProgress).toEqual({});
    expect(loaded.state.preferences).toEqual({ weeklyGoal: 3, motion: "system" });
  });
});
