import type { SrsCard } from "@/features/srs/model";

export type LessonProgress = {
  completed: boolean;
  score: number;
  attempts: number;
};

export type LevelTestProgress = {
  bestScore: number;
  passed: boolean;
};

export type LetterSkill = "listen" | "trace" | "recognize" | "form" | "read";

export type SkillSummary = { correct: number; total: number };

export type LearnerProfile = { firstName: string | null; onboardingSeen: boolean };

export type GamificationState = {
  xp: number;
  bestCombo: number;
  skills: Partial<Record<LetterSkill, SkillSummary>>;
};

export type LearningStateV2 = {
  version: 2;
  startedAt: string;
  lessonProgress: Record<string, LessonProgress>;
  levelTests: Record<string, LevelTestProgress>;
  mastery: Record<string, number>;
  srsCards: Record<string, SrsCard>;
  preferences: {
    weeklyGoal: number;
    motion: "system" | "reduced";
  };
  profile: LearnerProfile;
  gamification: GamificationState;
};

export type LearningState = LearningStateV2;

export type StorageMode = "persistent" | "temporary";

export type LoadedLearningState = {
  state: LearningState;
  mode: StorageMode;
};
