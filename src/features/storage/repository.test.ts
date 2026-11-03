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
    expect(result.state.version).toBe(3);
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
    expect((await repo.load()).state.version).toBe(3);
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
      version: 3,
      lessonProgress: legacy.lessonProgress,
      levelTests: legacy.levelTests,
      mastery: legacy.mastery,
      preferences: { dailyGoal: 20, motion: "reduced" },
      activity: { days: {}, frozenDays: [], freezes: 0 },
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
    expect(loaded.state.version).toBe(3);
    expect(loaded.state.lessonProgress).toEqual({});
    expect(loaded.state.preferences).toEqual({ dailyGoal: 20, motion: "system", reminder: { enabled: false, time: "19:00" }, writing: { keyboard: "nuqta", harakat: "ignored" }, theme: "system" });
  });

  it("keeps valid progress when a single entry is corrupted", async () => {
    const stored = {
      version: 2,
      lessonProgress: { ok: { completed: true, score: 0.9, attempts: 1 }, broken: { completed: "yes" } },
      mastery: { lettre_b: 0.8, lettre_t: 1.0000001 },
      srsCards: { bad: { id: "bad" } },
      preferences: { dailyGoal: 25, motion: "fast" },
      gamification: { xp: 40, bestCombo: -1, skills: {} },
    };
    const repo = createLearningRepository({ get: async () => stored, set: async () => {}, del: async () => {} });
    const { state } = await repo.load();
    expect(state.lessonProgress).toEqual({ ok: stored.lessonProgress.ok });
    expect(state.mastery).toEqual({ lettre_b: 0.8 });
    expect(state.srsCards).toEqual({});
    expect(state.preferences).toEqual({ dailyGoal: 20, motion: "system", reminder: { enabled: false, time: "19:00" }, writing: { keyboard: "nuqta", harakat: "ignored" }, theme: "system" });
    expect(state.gamification).toEqual({ xp: 40, bestCombo: 0, skills: {} });
  });

  it("keeps the writing preferences", async () => {
    const stored = { version: 3, preferences: { dailyGoal: 10, motion: "system", writing: { keyboard: "native", harakat: "required" } } };
    const repo = createLearningRepository({ get: async () => stored, set: async () => {}, del: async () => {} });
    expect((await repo.load()).state.preferences.writing).toEqual({ keyboard: "native", harakat: "required" });
  });

  it("keeps the Quran position and reader settings, and drops an invalid position", async () => {
    const read = async (quran: unknown) => (await createLearningRepository({ get: async () => ({ version: 3, quran }), set: async () => {}, del: async () => {} }).load()).state.quran;
    const defaults = { reciter: "alafasy", repeat: 1, fontSize: "m", font: "naskh", follow: true, echo: false, echoPause: "auto", bookmarks: [], tajweed: false, written: [], translations: ["hamidullah"], notes: {}, collections: [], goals: [], reading: { verses: [], days: {}, today: { day: "", verses: [] } }, practice: {} };
    expect(await read({ lastRead: { surah: 2, verse: 255 }, translation: false, speed: 0.75 })).toEqual({ lastRead: { surah: 2, verse: 255 }, translation: false, speed: 0.75, ...defaults });
    expect(await read({ lastRead: { surah: 115, verse: 1 }, speed: 3 })).toEqual({ lastRead: null, translation: true, speed: 1, ...defaults });
    expect(await read({ speed: 0.5, reciter: "husary", repeat: 0, fontSize: "xl", font: "amiri" })).toMatchObject({ speed: 0.5, reciter: "husary", repeat: 0, fontSize: "xl", font: "amiri" });
    expect(await read({ reciter: "inconnu", repeat: 2 })).toMatchObject({ reciter: "alafasy", repeat: 1 });
    expect(await read({ reciter: "sudais" })).toMatchObject({ reciter: "sudais" });
    expect(await read({ tajweed: true, written: ["114:1"] })).toMatchObject({ tajweed: true, written: ["114:1"] });
    expect((await read({ bookmarks: ["2:255", "1:1"] })).bookmarks).toEqual(["2:255", "1:1"]);
    expect((await read({ bookmarks: ["2:255", "x"] })).bookmarks).toEqual([]);
  });

  it("keeps translations, notes, collections, goals and reading, dropping invalid entries", async () => {
    const read = async (quran: unknown) => (await createLearningRepository({ get: async () => ({ version: 3, quran }), set: async () => {}, del: async () => {} }).load()).state.quran;
    const kept = await read({
      translations: ["maach", "noor"],
      notes: { "2:255": "Ayat al-Kursi", "2:255#3": "al-Hayy", "x": "bad", "1:1": "" },
      collections: [{ id: "c1", name: "Protection", verses: ["2:255", "113:1"] }, { id: "c2", name: "", verses: [] }],
      goals: [{ id: "g1", kind: "daily", verses: 5 }, { id: "g2", kind: "span", first: 18, last: 18, start: "2026-09-01", end: "2026-09-30" }, { id: "g3", kind: "span", first: 114, last: 78, start: "2026-09-01", end: "2026-09-30" }],
      reading: { verses: ["18:1"], days: { "2026-09-25": 1 }, today: { day: "2026-09-25", verses: ["18:1"] } },
    });
    expect(kept.translations).toEqual(["maach", "noor"]);
    expect(kept.notes).toEqual({ "2:255": "Ayat al-Kursi", "2:255#3": "al-Hayy" });
    expect(kept.collections).toEqual([{ id: "c1", name: "Protection", verses: ["2:255", "113:1"] }]);
    expect(kept.goals.map((goal) => goal.id)).toEqual(["g1", "g2"]);
    expect(kept.reading.days).toEqual({ "2026-09-25": 1 });
    expect((await read({ translations: [] })).translations).toEqual(["hamidullah"]);
    expect((await read({ translations: ["maach", "maach"] })).translations).toEqual(["hamidullah"]);
    expect((await read({ translations: ["inconnue"] })).translations).toEqual(["hamidullah"]);
  });

  it("keeps the study time per day and drops malformed days", async () => {
    const repo = createLearningRepository({ get: async () => ({ version: 3, study: { seconds: { "2026-09-25": 600, lundi: 5, "2026-09-26": -3 } } }), set: async () => {}, del: async () => {} });
    expect((await repo.load()).state.study).toEqual({ seconds: { "2026-09-25": 600 } });
  });

  it("backs up unreadable data before it can be overwritten", async () => {
    const data = new Map<string, unknown>([["nuqta:learning-state:v1", { version: 4, lessonProgress: { future: true } }]]);
    const repo = createLearningRepository({ get: async (key) => data.get(key), set: async (key, value) => { data.set(key, value); }, del: async (key) => { data.delete(key); } });
    const { state } = await repo.load();
    await repo.save(state);
    expect(data.get("nuqta:learning-state:v1:unreadable-backup")).toEqual({ version: 4, lessonProgress: { future: true } });
  });

  it("round-trips daily activity and drops malformed days", async () => {
    const stored = { version: 3, activity: { days: { "2026-09-24": 30, "2026-09-25": 10, yesterday: 5, "2026-09-26": -1 }, frozenDays: ["2026-09-23"], freezes: 1 }, preferences: { dailyGoal: 30, motion: "system" } };
    const repo = createLearningRepository({ get: async () => stored, set: async () => {}, del: async () => {} });
    const { state } = await repo.load();
    expect(state.activity).toEqual({ days: { "2026-09-24": 30, "2026-09-25": 10 }, frozenDays: ["2026-09-23"], freezes: 1 });
    expect(state.preferences.dailyGoal).toBe(30);
  });

  it("keeps a valid reminder and rejects a malformed time", async () => {
    const load = async (reminder: unknown) => (await createLearningRepository({ get: async () => ({ version: 3, preferences: { dailyGoal: 10, motion: "system", reminder } }), set: async () => {}, del: async () => {} }).load()).state.preferences.reminder;
    expect(await load({ enabled: true, time: "07:30" })).toEqual({ enabled: true, time: "07:30" });
    expect(await load({ enabled: true, time: "25:00" })).toEqual({ enabled: false, time: "19:00" });
  });
});

