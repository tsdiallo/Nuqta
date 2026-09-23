"use client";

import { create } from "zustand";
import { emptyLearningState, recordLevelTest } from "@/features/progress/model";
import { createLearningRepository, type LearningRepository } from "@/features/storage/repository";
import type { LearningStateV1, StorageMode } from "@/features/storage/types";
import { createOrStrengthenCard, reviewCard } from "@/features/srs/scheduler";
import type { ReviewRating } from "@/features/srs/model";

type LearningStore = {
  learning: LearningStateV1;
  storageMode: StorageMode;
  hydrated: boolean;
  hydrate(): Promise<void>;
  completeLesson(lessonId: string, score: number): Promise<void>;
  submitLevelTest(levelId: string, score: number): Promise<void>;
  recordExerciseErrors(items: { exerciseId: string; front: string; back: string }[]): Promise<void>;
  reviewSrsCard(cardId: string, rating: ReviewRating, now?: Date): Promise<void>;
  setPreference<K extends keyof LearningStateV1["preferences"]>(key: K, value: LearningStateV1["preferences"][K]): Promise<void>;
  reset(): Promise<void>;
};

export function createLearningStore(repository: LearningRepository) {
  return create<LearningStore>((set, get) => ({
    learning: emptyLearningState(),
    storageMode: "persistent",
    hydrated: false,
    async hydrate() {
      const loaded = await repository.load();
      set({ learning: loaded.state, storageMode: loaded.mode, hydrated: true });
    },
    async completeLesson(lessonId, score) {
      const learning = get().learning;
      const previous = learning.lessonProgress[lessonId];
      const next = {
        ...learning,
        lessonProgress: {
          ...learning.lessonProgress,
          [lessonId]: { completed: true, score: Math.max(previous?.score ?? 0, score), attempts: (previous?.attempts ?? 0) + 1 },
        },
      };
      const storageMode = await repository.save(next);
      set({ learning: next, storageMode });
    },
    async submitLevelTest(levelId, score) {
      const next = recordLevelTest(get().learning, levelId, score);
      const storageMode = await repository.save(next);
      set({ learning: next, storageMode });
    },
    async recordExerciseErrors(items) {
      const learning = get().learning;
      const now = new Date();
      const srsCards = { ...learning.srsCards };
      for (const item of items) {
        const id = `exercise:${item.exerciseId}`;
        srsCards[id] = createOrStrengthenCard(srsCards[id], { contentId: item.exerciseId, contentType: "exercise", front: item.front, back: item.back }, now);
      }
      const next = { ...learning, srsCards };
      const storageMode = await repository.save(next);
      set({ learning: next, storageMode });
    },
    async reviewSrsCard(cardId, rating, now = new Date()) {
      const learning = get().learning;
      const card = learning.srsCards[cardId];
      if (!card) return;
      const next = { ...learning, srsCards: { ...learning.srsCards, [cardId]: reviewCard(card, rating, now) } };
      const storageMode = await repository.save(next);
      set({ learning: next, storageMode });
    },
    async setPreference(key, value) {
      const learning = get().learning;
      const next = { ...learning, preferences: { ...learning.preferences, [key]: value } };
      const storageMode = await repository.save(next);
      set({ learning: next, storageMode });
    },
    async reset() {
      await repository.reset();
      set({ learning: emptyLearningState(), storageMode: "persistent" });
    },
  }));
}

export const useLearningStore = createLearningStore(createLearningRepository());
