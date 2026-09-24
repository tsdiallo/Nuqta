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
});
