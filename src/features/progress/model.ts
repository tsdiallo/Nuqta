import type { LearningState } from "@/features/storage/types";

export const PASS_THRESHOLD = 0.8;

export type ProgressLevel = {
  id: string;
  prerequis: readonly string[];
  unites: readonly { lecons: readonly { id: string }[] }[];
};

export function emptyLearningState(): LearningState {
  return {
    version: 2,
    startedAt: new Date().toISOString(),
    lessonProgress: {},
    levelTests: {},
    mastery: {},
    srsCards: {},
    preferences: { weeklyGoal: 3, motion: "system" },
    profile: { firstName: null, onboardingSeen: false },
    gamification: { xp: 0, bestCombo: 0, skills: {} },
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

// Marks a lesson completed, keeping its best score, and folds the score into each content's mastery.
export function recordLessonCompletion(state: LearningState, lessonId: string, score: number, contentIds: readonly string[] = []): LearningState {
  const previous = state.lessonProgress[lessonId];
  const mastery = { ...state.mastery };
  for (const id of contentIds) mastery[id] = mastery[id] === undefined ? score : (mastery[id] + score) / 2;
  return {
    ...state,
    mastery,
    lessonProgress: {
      ...state.lessonProgress,
      [lessonId]: { completed: true, score: Math.max(previous?.score ?? 0, score), attempts: (previous?.attempts ?? 0) + 1 },
    },
  };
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
