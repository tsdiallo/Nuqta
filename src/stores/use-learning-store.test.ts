import { describe, expect, it } from "vitest";
import { emptyLearningState } from "@/features/progress/model";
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
