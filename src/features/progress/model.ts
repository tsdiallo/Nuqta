import type { LearningState, LetterSkill, SkillSummary } from "@/features/storage/types";
import { DEFAULT_DAILY_GOAL, emptyActivity } from "./activity";

export const PASS_THRESHOLD = 0.8;

export type ProgressLevel = {
  id: string;
  prerequis: readonly string[];
  unites: readonly { lecons: readonly { id: string }[] }[];
};

export function emptyLearningState(): LearningState {
  return {
    version: 3,
    startedAt: new Date().toISOString(),
    lessonProgress: {},
    levelTests: {},
    mastery: {},
    srsCards: {},
    preferences: { dailyGoal: DEFAULT_DAILY_GOAL, motion: "system", reminder: { enabled: false, time: "19:00" }, writing: { keyboard: "nuqta", harakat: "ignored" }, theme: "system" },
    profile: { firstName: null, onboardingSeen: false },
    gamification: { xp: 0, bestCombo: 0, skills: {} },
    activity: emptyActivity(),
    quran: { lastRead: null, translation: true, speed: 1, reciter: "alafasy", repeat: 1, fontSize: "m", font: "naskh", follow: true, echo: false, echoPause: "auto", bookmarks: [], tajweed: false, written: [], translations: ["hamidullah"], notes: {}, collections: [], goals: [], reading: { verses: [], days: {}, today: { day: "", verses: [] } }, practice: {} },
    study: { seconds: {} },
  };
}

export function recordLevelTest(state: LearningState, levelId: string, score: number): LearningState {
  const previous = state.levelTests[levelId];
  const bestScore = Math.max(previous?.bestScore ?? 0, score);
  return {
    ...state,
    levelTests: {
      ...state.levelTests,
      [levelId]: { bestScore, passed: bestScore >= PASS_THRESHOLD },
    },
  };
}

// Folds a session score into the mastery of each practiced content.
export function updateMastery(state: LearningState, contentIds: readonly string[], score: number): LearningState {
  const mastery = { ...state.mastery };
  for (const id of contentIds) mastery[id] = mastery[id] === undefined ? score : (mastery[id] + score) / 2;
  return { ...state, mastery };
}

// Marks a lesson completed, keeping its best score, and folds the score into each content's mastery.
export function recordLessonCompletion(state: LearningState, lessonId: string, score: number, contentIds: readonly string[] = []): LearningState {
  const previous = state.lessonProgress[lessonId];
  const next = updateMastery(state, contentIds, score);
  return {
    ...next,
    lessonProgress: {
      ...next.lessonProgress,
      [lessonId]: { completed: true, score: Math.max(previous?.score ?? 0, score), attempts: (previous?.attempts ?? 0) + 1 },
    },
  };
}

// Adds a session's per-skill results and best combo; XP is recorded separately with the day's activity.
export function applySessionRewards(state: LearningState, rewards: { bestCombo: number; skills: Partial<Record<LetterSkill, SkillSummary>> }): LearningState {
  const skills = { ...state.gamification.skills };
  for (const [skill, summary] of Object.entries(rewards.skills) as [LetterSkill, SkillSummary][]) {
    const current = skills[skill] ?? { correct: 0, total: 0 };
    skills[skill] = { correct: current.correct + summary.correct, total: current.total + summary.total };
  }
  return { ...state, gamification: { ...state.gamification, bestCombo: Math.max(state.gamification.bestCombo, rewards.bestCombo), skills } };
}

export function getUnlockedLevelIds(state: LearningState, levels: readonly ProgressLevel[]): string[] {
  return levels
    .filter((level) => level.prerequis.every((id) => state.levelTests[id]?.passed === true))
    .map((level) => level.id);
}

export function getNextLessonId(state: LearningState, levels: readonly ProgressLevel[]): string | null {
  const unlocked = new Set(getUnlockedLevelIds(state, levels));
  for (const level of levels) {
    if (!unlocked.has(level.id)) continue;
    for (const unit of level.unites) for (const lesson of unit.lecons) {
      if (!state.lessonProgress[lesson.id]?.completed) return lesson.id;
    }
  }
  return null;
}

export function getOverallMastery(state: LearningState): number {
  const values = Object.values(state.mastery);
  return values.length === 0 ? 0 : values.reduce((sum, value) => sum + value, 0) / values.length;
}

export function getWeakContentIds(state: LearningState, threshold = 0.6): string[] {
  return Object.entries(state.mastery).filter(([, score]) => score < threshold).map(([id]) => id);
}
