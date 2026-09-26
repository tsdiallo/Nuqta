"use client";

import { create } from "zustand";
import { applySessionRewards, emptyLearningState, recordLessonCompletion, recordLevelTest, updateMastery } from "@/features/progress/model";
import { recordActivity, REVIEW_XP } from "@/features/progress/activity";
import { createLearningRepository, type LearningRepository } from "@/features/storage/repository";
import { newId, recordReading } from "@/features/quran/goals";
import { recordStudy } from "@/features/progress/study-time";
import type { LearningState, LetterSkill, QuranGoal, SkillSummary, StorageMode } from "@/features/storage/types";

type SessionInput = { score: number; contentIds: string[]; xp: number; bestCombo: number; skills: Partial<Record<LetterSkill, SkillSummary>> };
import { createOrStrengthenCard, reviewCard } from "@/features/srs/scheduler";
import type { ReviewRating } from "@/features/srs/model";
import { normalizeFirstName } from "@/features/profile/first-name";

type LearningStore = {
  learning: LearningState;
  storageMode: StorageMode;
  hydrated: boolean;
  hydrate(): Promise<void>;
  completeLesson(lessonId: string, score: number, contentIds?: string[], xp?: number): Promise<void>;
  completeLearningSession(input: SessionInput & { lessonId: string }): Promise<void>;
  completePractice(input: SessionInput): Promise<void>;
  submitLevelTest(levelId: string, score: number, xp?: number): Promise<void>;
  completeWriting(xp: number): Promise<void>;
  updateQuran(patch: Partial<LearningState["quran"]>): Promise<void>;
  toggleBookmark(verseKey: string): Promise<void>;
  markVerseWritten(verseKey: string): Promise<void>;
  recordVerseRead(verseKey: string, now?: Date): Promise<void>;
  addStudyTime(seconds: number, now?: Date): Promise<void>;
  completeQuranSession(input: { surah: number; score: number; xp: number; missed: { key: string; reference: string; text: string }[] }): Promise<void>;
  setNote(noteKey: string, text: string): Promise<void>;
  createCollection(name: string, verseKey?: string): Promise<string | null>;
  toggleCollectionVerse(collectionId: string, verseKey: string): Promise<void>;
  renameCollection(collectionId: string, name: string): Promise<void>;
  deleteCollection(collectionId: string): Promise<void>;
  addGoal(goal: QuranGoal): Promise<void>;
  removeGoal(goalId: string): Promise<void>;
  addVerseReview(verse: { key: string; reference: string; text: string }): Promise<void>;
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
    async completeLesson(lessonId, score, contentIds = [], xp = 0) {
      if (!get().hydrated) await get().hydrate();
      const next = recordActivity(recordLessonCompletion(get().learning, lessonId, score, contentIds), xp, new Date());
      const storageMode = await repository.save(next);
      set({ learning: next, storageMode });
    },
    async submitLevelTest(levelId, score, xp = 0) {
      if (!get().hydrated) await get().hydrate();
      const next = recordActivity(recordLevelTest(get().learning, levelId, score), xp, new Date());
      const storageMode = await repository.save(next);
      set({ learning: next, storageMode });
    },
    async completeWriting(xp) {
      if (!get().hydrated) await get().hydrate();
      const next = recordActivity(get().learning, xp, new Date());
      // Applied before saving: a change made while the save runs (a verse marked written) is kept.
      set({ learning: next });
      set({ storageMode: await repository.save(next) });
    },
    async updateQuran(patch) {
      if (!get().hydrated) await get().hydrate();
      const learning = get().learning;
      const next = { ...learning, quran: { ...learning.quran, ...patch } };
      // Applied at once, like preferences, so the reader reacts before the save completes.
      set({ learning: next });
      set({ storageMode: await repository.save(next) });
    },
    async toggleBookmark(verseKey) {
      if (!get().hydrated) await get().hydrate();
      const bookmarks = get().learning.quran.bookmarks;
      await get().updateQuran({ bookmarks: bookmarks.includes(verseKey) ? bookmarks.filter((key) => key !== verseKey) : [...bookmarks, verseKey] });
    },
    async markVerseWritten(verseKey) {
      if (!get().hydrated) await get().hydrate();
      const quran = get().learning.quran;
      const reading = recordReading(quran.reading, verseKey, new Date());
      if (!quran.written.includes(verseKey) || reading !== quran.reading) await get().updateQuran({ written: quran.written.includes(verseKey) ? quran.written : [...quran.written, verseKey], reading });
    },
    async completeQuranSession({ surah, score, xp, missed }) {
      if (!get().hydrated) await get().hydrate();
      const now = new Date();
      const learning = recordActivity(get().learning, xp, now);
      const previous = learning.quran.practice[surah];
      const practice = { ...learning.quran.practice, [surah]: { best: Math.max(previous?.best ?? 0, Math.min(1, Math.max(0, score))), sessions: (previous?.sessions ?? 0) + 1 } };
      // A verse missed comes back in the reviews; one already there keeps its schedule.
      const srsCards = { ...learning.srsCards };
      for (const verse of missed) {
        const id = `verse:${verse.key}`;
        srsCards[id] ??= createOrStrengthenCard(undefined, { contentId: verse.key, contentType: "verse", front: verse.reference, back: verse.text }, now);
      }
      const next = { ...learning, srsCards, quran: { ...learning.quran, practice } };
      set({ learning: next });
      set({ storageMode: await repository.save(next) });
    },
    async addStudyTime(seconds, now = new Date()) {
      if (!get().hydrated) await get().hydrate();
      if (seconds <= 0) return;
      const learning = get().learning;
      const next = { ...learning, study: { seconds: recordStudy(learning.study.seconds, seconds, now) } };
      set({ learning: next });
      set({ storageMode: await repository.save(next) });
    },
    async recordVerseRead(verseKey, now = new Date()) {
      if (!get().hydrated) await get().hydrate();
      const reading = get().learning.quran.reading;
      const next = recordReading(reading, verseKey, now);
      if (next !== reading) await get().updateQuran({ reading: next });
    },
    async setNote(noteKey, text) {
      if (!get().hydrated) await get().hydrate();
      const notes = { ...get().learning.quran.notes };
      const trimmed = text.trim().slice(0, 2000);
      if (trimmed) notes[noteKey] = trimmed;
      else delete notes[noteKey];
      await get().updateQuran({ notes });
    },
    async createCollection(name, verseKey) {
      if (!get().hydrated) await get().hydrate();
      const trimmed = name.trim().replace(/\s+/g, " ").slice(0, 60);
      if (!trimmed) return null;
      const id = newId();
      await get().updateQuran({ collections: [...get().learning.quran.collections, { id, name: trimmed, verses: verseKey ? [verseKey] : [] }] });
      return id;
    },
    async toggleCollectionVerse(collectionId, verseKey) {
      if (!get().hydrated) await get().hydrate();
      await get().updateQuran({ collections: get().learning.quran.collections.map((collection) => collection.id !== collectionId ? collection : { ...collection, verses: collection.verses.includes(verseKey) ? collection.verses.filter((key) => key !== verseKey) : [...collection.verses, verseKey] }) });
    },
    async renameCollection(collectionId, name) {
      if (!get().hydrated) await get().hydrate();
      const trimmed = name.trim().replace(/\s+/g, " ").slice(0, 60);
      if (trimmed) await get().updateQuran({ collections: get().learning.quran.collections.map((collection) => collection.id === collectionId ? { ...collection, name: trimmed } : collection) });
    },
    async deleteCollection(collectionId) {
      if (!get().hydrated) await get().hydrate();
      await get().updateQuran({ collections: get().learning.quran.collections.filter((collection) => collection.id !== collectionId) });
    },
    async addGoal(goal) {
      if (!get().hydrated) await get().hydrate();
      await get().updateQuran({ goals: [...get().learning.quran.goals, goal] });
    },
    async removeGoal(goalId) {
      if (!get().hydrated) await get().hydrate();
      await get().updateQuran({ goals: get().learning.quran.goals.filter((goal) => goal.id !== goalId) });
    },
    async addVerseReview(verse) {
      if (!get().hydrated) await get().hydrate();
      const learning = get().learning;
      const id = `verse:${verse.key}`;
      // A verse already in the reviews keeps its schedule.
      if (learning.srsCards[id]) return;
      const card = createOrStrengthenCard(undefined, { contentId: verse.key, contentType: "verse", front: verse.reference, back: verse.text }, new Date());
      const next = { ...learning, srsCards: { ...learning.srsCards, [id]: card } };
      set({ learning: next });
      set({ storageMode: await repository.save(next) });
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
      const next = recordActivity({ ...learning, srsCards: { ...learning.srsCards, [cardId]: reviewCard(card, rating, now) } }, REVIEW_XP, now);
      const storageMode = await repository.save(next);
      set({ learning: next, storageMode });
    },
    async setPreference(key, value) {
      if (!get().hydrated) await get().hydrate();
      const learning = get().learning;
      const next = { ...learning, preferences: { ...learning.preferences, [key]: value } };
      // Applied before saving so controls (switches, radios) reflect the choice at once;
      // save() never rejects: it falls back to memory and reports the storage mode.
      set({ learning: next });
      set({ storageMode: await repository.save(next) });
    },
    async completeLearningSession(input) {
      if (!get().hydrated) await get().hydrate();
      const completed = recordLessonCompletion(get().learning, input.lessonId, input.score, input.contentIds);
      const next = recordActivity(applySessionRewards(completed, input), input.xp, new Date());
      const storageMode = await repository.save(next);
      set({ learning: next, storageMode });
    },
    async completePractice(input) {
      if (!get().hydrated) await get().hydrate();
      const practiced = updateMastery(get().learning, input.contentIds, input.score);
      const next = recordActivity(applySessionRewards(practiced, input), input.xp, new Date());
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
