"use client";

import { create } from "zustand";
import { emptyLearningState, recordLevelTest } from "@/features/progress/model";
import { createLearningRepository, type LearningRepository } from "@/features/storage/repository";
import type { LearningState, LetterSkill, SkillSummary, StorageMode } from "@/features/storage/types";
import { createOrStrengthenCard, reviewCard } from "@/features/srs/scheduler";
import type { ReviewRating } from "@/features/srs/model";
import { normalizeFirstName } from "@/features/profile/first-name";

type LearningStore = {
  learning: LearningState;
  storageMode: StorageMode;
  hydrated: boolean;
  hydrate(): Promise<void>;
  completeLesson(lessonId: string, score: number, contentIds?: string[]): Promise<void>;
  completeLearningSession(input: { lessonId: string; score: number; contentIds: string[]; xp: number; bestCombo: number; skills: Partial<Record<LetterSkill, SkillSummary>> }): Promise<void>;
  submitLevelTest(levelId: string, score: number): Promise<void>;
  recordExerciseErrors(items: { exerciseId: string; front: string; back: string }[]): Promise<void>;
  reviewSrsCard(cardId: string, rating: ReviewRating, now?: Date): Promise<void>;
  setPreference<K extends keyof LearningState["preferences"]>(key: K, value: LearningState["preferences"][K]): Promise<void>;
  setLearnerName(firstName: string | null): Promise<void>;
  reset(): Promise<void>;
};

export function createLearningStore(repository: LearningRepository) {
  let hydrationPromise: Promise<void> | null = null;
  return create<LearningStore>((set, get) => ({
    learning: emptyLearningState(),
    storageMode: "persistent",
    hydrated: false,
    async hydrate() {
      if (get().hydrated) return;
      hydrationPromise ??= repository.load().then((loaded) => { set({ learning: loaded.state, storageMode: loaded.mode, hydrated: true }); });
      await hydrationPromise;
    },
    async completeLesson(lessonId, score, contentIds = []) {
      if (!get().hydrated) await get().hydrate();
      const learning = get().learning;
      const previous = learning.lessonProgress[lessonId];
      const mastery = { ...learning.mastery };
      for (const id of contentIds) mastery[id] = mastery[id] === undefined ? score : (mastery[id] + score) / 2;
      const next = {
        ...learning,
        mastery,
        lessonProgress: {
          ...learning.lessonProgress,
          [lessonId]: { completed: true, score: Math.max(previous?.score ?? 0, score), attempts: (previous?.attempts ?? 0) + 1 },
        },
      };
      const storageMode = await repository.save(next);
      set({ learning: next, storageMode });
    },
    async submitLevelTest(levelId, score) {
      if (!get().hydrated) await get().hydrate();
      const next = recordLevelTest(get().learning, levelId, score);
      const storageMode = await repository.save(next);
      set({ learning: next, storageMode });
    },
    async recordExerciseErrors(items) {
      if (!get().hydrated) await get().hydrate();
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
      if (!get().hydrated) await get().hydrate();
      const learning = get().learning;
      const card = learning.srsCards[cardId];
      if (!card) return;
      const next = { ...learning, srsCards: { ...learning.srsCards, [cardId]: reviewCard(card, rating, now) } };
      const storageMode = await repository.save(next);
      set({ learning: next, storageMode });
    },
    async setPreference(key, value) {
      if (!get().hydrated) await get().hydrate();
      const learning = get().learning;
      const next = { ...learning, preferences: { ...learning.preferences, [key]: value } };
      const storageMode = await repository.save(next);
      set({ learning: next, storageMode });
    },
    async completeLearningSession(input) {
      if (!get().hydrated) await get().hydrate();
      const learning = get().learning;
      const previous = learning.lessonProgress[input.lessonId];
      const mastery = { ...learning.mastery };
      for (const id of input.contentIds) mastery[id] = mastery[id] === undefined ? input.score : (mastery[id] + input.score) / 2;
      const skills = { ...learning.gamification.skills };
      for (const [skill, summary] of Object.entries(input.skills) as [LetterSkill, SkillSummary][]) {
        const current = skills[skill] ?? { correct: 0, total: 0 };
        skills[skill] = { correct: current.correct + summary.correct, total: current.total + summary.total };
      }
      const next: LearningState = {
        ...learning,
        mastery,
        lessonProgress: {
          ...learning.lessonProgress,
          [input.lessonId]: { completed: true, score: Math.max(previous?.score ?? 0, input.score), attempts: (previous?.attempts ?? 0) + 1 },
        },
        gamification: {
          xp: learning.gamification.xp + input.xp,
          bestCombo: Math.max(learning.gamification.bestCombo, input.bestCombo),
          skills,
        },
      };
      const storageMode = await repository.save(next);
      set({ learning: next, storageMode });
    },
    async setLearnerName(firstName) {
      if (!get().hydrated) await get().hydrate();
      const learning = get().learning;
      const next = { ...learning, profile: { firstName: normalizeFirstName(firstName ?? ""), onboardingSeen: true } };
      const storageMode = await repository.save(next);
      set({ learning: next, storageMode });
    },
    async reset() {
      await repository.reset();
      const loaded = await repository.load();
      set({ learning: loaded.state, storageMode: loaded.mode, hydrated: true });
    },
  }));
}

export const useLearningStore = createLearningStore(createLearningRepository());
