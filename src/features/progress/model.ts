import type { LearningStateV1 } from "@/features/storage/types";

export const PASS_THRESHOLD = 0.8;

export type ProgressLevel = {
  id: string;
  prerequis: readonly string[];
  unites: readonly { lecons: readonly { id: string }[] }[];
};

export function emptyLearningState(): LearningStateV1 {
  return {
    version: 1,
    startedAt: new Date().toISOString(),
    lessonProgress: {},
    levelTests: {},
    mastery: {},
    srsCards: {},
    preferences: { weeklyGoal: 3, motion: "system" },
  };
}

export function recordLevelTest(state: LearningStateV1, levelId: string, score: number): LearningStateV1 {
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

export function getUnlockedLevelIds(state: LearningStateV1, levels: readonly ProgressLevel[]): string[] {
  return levels
    .filter((level) => level.prerequis.every((id) => state.levelTests[id]?.passed === true))
    .map((level) => level.id);
}

export function getNextLessonId(state: LearningStateV1, levels: readonly ProgressLevel[]): string | null {
  const unlocked = new Set(getUnlockedLevelIds(state, levels));
  for (const level of levels) {
    if (!unlocked.has(level.id)) continue;
    for (const unit of level.unites) for (const lesson of unit.lecons) {
      if (!state.lessonProgress[lesson.id]?.completed) return lesson.id;
    }
  }
  return null;
}

export function getOverallMastery(state: LearningStateV1): number {
  const values = Object.values(state.mastery);
  return values.length === 0 ? 0 : values.reduce((sum, value) => sum + value, 0) / values.length;
}

export function getWeakContentIds(state: LearningStateV1, threshold = 0.6): string[] {
  return Object.entries(state.mastery).filter(([, score]) => score < threshold).map(([id]) => id);
}
