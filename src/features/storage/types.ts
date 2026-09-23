export type LessonProgress = {
  completed: boolean;
  score: number;
  attempts: number;
};

export type LevelTestProgress = {
  bestScore: number;
  passed: boolean;
};

export type LearningStateV1 = {
  version: 1;
  startedAt: string;
  lessonProgress: Record<string, LessonProgress>;
  levelTests: Record<string, LevelTestProgress>;
  mastery: Record<string, number>;
  srsCards: Record<string, SrsCard>;
  preferences: {
    weeklyGoal: number;
    motion: "system" | "reduced";
  };
};

export type StorageMode = "persistent" | "temporary";

export type LoadedLearningState = {
  state: LearningStateV1;
  mode: StorageMode;
};
import type { SrsCard } from "@/features/srs/model";
