import { describe, expect, it } from "vitest";
import { emptyLearningState } from "@/features/progress/model";
import { getStreak, getTodayXp, REVIEW_XP } from "@/features/progress/activity";
import { createOrStrengthenCard } from "@/features/srs/scheduler";
import { createLearningRepository } from "@/features/storage/repository";
import { createLearningStore } from "./use-learning-store";

describe("learning store hydration", () => {
  it("hydrates before a direct-route mutation and preserves existing progress", async () => {
    const data = new Map<string, unknown>();
    const existing = emptyLearningState();
    existing.lessonProgress.existing = { completed: true, score: 1, attempts: 1 };
    const repository = createLearningRepository({ get: async (key) => data.get(key), set: async (key, value) => { data.set(key, value); }, del: async (key) => { data.delete(key); } });
    await repository.save(existing);
    const store = createLearningStore(repository);

    await store.getState().completeLesson("new", 0.8);

    expect((await repository.load()).state.lessonProgress).toMatchObject({ existing: { completed: true }, new: { completed: true } });
  });

  it("normalizes and persists the learner name after hydration", async () => {
    const data = new Map<string, unknown>();
    const repository = createLearningRepository({ get: async (key) => data.get(key), set: async (key, value) => { data.set(key, value); }, del: async (key) => { data.delete(key); } });
    const store = createLearningStore(repository);

    await store.getState().setLearnerName("  Aïcha   Diallo  ");

    expect(store.getState().learning.profile).toEqual({ firstName: "Aïcha Diallo", onboardingSeen: true });
    expect((await repository.load()).state.profile).toEqual({ firstName: "Aïcha Diallo", onboardingSeen: true });
  });

  it("persists lesson progress and gamification atomically", async () => {
    const data = new Map<string, unknown>();
    const repository = createLearningRepository({ get: async (key) => data.get(key), set: async (key, value) => { data.set(key, value); }, del: async (key) => { data.delete(key); } });
    const store = createLearningStore(repository);

    await store.getState().completeLearningSession({
      lessonId: "n0u2l1",
      score: 0.8,
      contentIds: ["lettre_alif"],
      xp: 34,
      bestCombo: 4,
      skills: { listen: { correct: 2, total: 3 }, trace: { correct: 1, total: 1 } },
    });

    const saved = (await repository.load()).state;
    expect(saved.lessonProgress.n0u2l1).toEqual({ completed: true, score: 0.8, attempts: 1 });
    expect(saved.mastery.lettre_alif).toBe(0.8);
    expect(saved.gamification).toEqual({ xp: 34, bestCombo: 4, skills: { listen: { correct: 2, total: 3 }, trace: { correct: 1, total: 1 } } });
  });
});

describe("learning store daily activity", () => {
  const memoryRepository = () => {
    const data = new Map<string, unknown>();
    return createLearningRepository({ get: async (key) => data.get(key), set: async (key, value) => { data.set(key, value); }, del: async (key) => { data.delete(key); } });
  };

  it("counts session, practice and review XP toward today and the streak", async () => {
    const store = createLearningStore(memoryRepository());
    const now = new Date();
    await store.getState().completeLearningSession({ lessonId: "l1", score: 1, contentIds: ["lettre_b"], xp: 40, bestCombo: 4, skills: { trace: { correct: 1, total: 1 } } });
    await store.getState().completePractice({ score: 0.5, contentIds: ["lettre_b"], xp: 20, bestCombo: 2, skills: { trace: { correct: 1, total: 2 } } });
    const learning = store.getState().learning;
    expect(learning.gamification).toMatchObject({ xp: 60, bestCombo: 4, skills: { trace: { correct: 2, total: 3 } } });
    expect(learning.mastery.lettre_b).toBe(0.75);
    expect(learning.lessonProgress).not.toHaveProperty("entrainement");
    expect(getTodayXp(learning.activity, now)).toBe(60);
    expect(getStreak(learning.activity, now)).toMatchObject({ days: 1, activeToday: true });
  });

  it("counts writing XP toward today without touching lessons or mastery", async () => {
    const store = createLearningStore(memoryRepository());
    const now = new Date();
    await store.getState().completeWriting(30);
    const learning = store.getState().learning;
    expect(learning.gamification.xp).toBe(30);
    expect(getTodayXp(learning.activity, now)).toBe(30);
    expect(learning.lessonProgress).toEqual({});
    expect(learning.mastery).toEqual({});
  });

  it("bookmarks verses, records written verses and adds a verse to the reviews once", async () => {
    const store = createLearningStore(memoryRepository());
    await store.getState().toggleBookmark("2:255");
    await store.getState().toggleBookmark("1:1");
    await store.getState().toggleBookmark("2:255");
    expect(store.getState().learning.quran.bookmarks).toEqual(["1:1"]);
    await store.getState().markVerseWritten("114:1");
    await store.getState().markVerseWritten("114:1");
    expect(store.getState().learning.quran.written).toEqual(["114:1"]);
    const verse = { key: "1:2", reference: "Al-Fatihah 1:2", text: "ٱلْحَمْدُ لِلَّهِ رَبِّ ٱلْعَٰلَمِينَ" };
    await store.getState().addVerseReview(verse);
    const card = store.getState().learning.srsCards["verse:1:2"];
    expect(card).toMatchObject({ contentType: "verse", contentId: "1:2", front: "Al-Fatihah 1:2", back: verse.text });
    await store.getState().addVerseReview({ ...verse, text: "autre" });
    expect(store.getState().learning.srsCards["verse:1:2"]).toEqual(card);
  });

  it("keeps notes, collections, goals and the verses read each day", async () => {
    const store = createLearningStore(memoryRepository());
    await store.getState().setNote("2:255", "  Ayat al-Kursi  ");
    await store.getState().setNote("2:255#3", "al-Hayy");
    await store.getState().setNote("2:255#3", "   ");
    expect(store.getState().learning.quran.notes).toEqual({ "2:255": "Ayat al-Kursi" });
    const id = await store.getState().createCollection("  Protection  ", "2:255");
    expect(await store.getState().createCollection("   ")).toBeNull();
    await store.getState().toggleCollectionVerse(id!, "113:1");
    await store.getState().toggleCollectionVerse(id!, "2:255");
    await store.getState().renameCollection(id!, "Du matin");
    expect(store.getState().learning.quran.collections).toEqual([{ id, name: "Du matin", verses: ["113:1"] }]);
    await store.getState().deleteCollection(id!);
    expect(store.getState().learning.quran.collections).toEqual([]);
    await store.getState().addGoal({ id: "g", kind: "daily", verses: 5 });
    expect(store.getState().learning.quran.goals).toHaveLength(1);
    await store.getState().removeGoal("g");
    expect(store.getState().learning.quran.goals).toEqual([]);
    const now = new Date(2026, 8, 26, 10);
    await store.getState().recordVerseRead("18:1", now);
    await store.getState().recordVerseRead("18:1", now);
    await store.getState().markVerseWritten("18:2");
    const reading = store.getState().learning.quran.reading;
    expect(reading.verses).toEqual(["18:1", "18:2"]);
  });

  it("records a Quran exercise session: best score, XP and missed verses in the reviews", async () => {
    const store = createLearningStore(memoryRepository());
    await store.getState().completeQuranSession({ surah: 112, score: 0.75, xp: 60, missed: [{ key: "112:2", reference: "Al-Ikhlas 112:2", text: "ٱللَّهُ ٱلصَّمَدُ" }] });
    await store.getState().completeQuranSession({ surah: 112, score: 0.5, xp: 40, missed: [{ key: "112:2", reference: "Al-Ikhlas 112:2", text: "autre" }] });
    const learning = store.getState().learning;
    expect(learning.quran.practice).toEqual({ 112: { best: 0.75, sessions: 2 } });
    expect(learning.gamification.xp).toBe(100);
    expect(learning.srsCards["verse:112:2"]).toMatchObject({ contentType: "verse", back: "ٱللَّهُ ٱلصَّمَدُ" });
  });

  it("adds study time to the day", async () => {
    const store = createLearningStore(memoryRepository());
    const now = new Date(2026, 8, 26, 10);
    await store.getState().addStudyTime(60, now);
    await store.getState().addStudyTime(30.4, now);
    await store.getState().addStudyTime(0, now);
    expect(store.getState().learning.study.seconds).toEqual({ "2026-09-26": 90 });
  });

  it("keeps a verse marked written while the writing XP is being saved", async () => {
    const store = createLearningStore(memoryRepository());
    await store.getState().hydrate();
    await Promise.all([store.getState().completeWriting(10), store.getState().markVerseWritten("1:1")]);
    expect(store.getState().learning.quran.written).toEqual(["1:1"]);
    expect(store.getState().learning.gamification.xp).toBe(10);
  });

  it("rewards each reviewed card", async () => {
    const store = createLearningStore(memoryRepository());
    await store.getState().hydrate();
    const now = new Date();
    const card = createOrStrengthenCard(undefined, { contentId: "e1", contentType: "exercise", front: "Q", back: "R" }, now);
    store.setState({ learning: { ...store.getState().learning, srsCards: { [card.id]: card } } });
    await store.getState().reviewSrsCard(card.id, "good", now);
    expect(getTodayXp(store.getState().learning.activity, now)).toBe(REVIEW_XP);
  });
});

describe("learning store preferences", () => {
  it("applies a preference before its save completes", async () => {
    let release: () => void = () => undefined;
    const pending = new Promise<void>((resolve) => { release = resolve; });
    const repository = createLearningRepository({ get: async () => undefined, set: () => pending, del: async () => undefined });
    const store = createLearningStore(repository);
    await store.getState().hydrate();

    const saving = store.getState().setPreference("dailyGoal", 30);
    expect(store.getState().learning.preferences.dailyGoal).toBe(30);
    release();
    await saving;
    expect(store.getState().storageMode).toBe("persistent");
  });
});
