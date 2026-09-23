"use client";

import type { Level } from "@/features/curriculum/schema";
import { getUnlockedLevelIds } from "./model";
import { LevelPath } from "./level-path";
import { useLearningStore } from "@/stores/use-learning-store";

export function PathClient({ levels }: { levels: Level[] }) {
  const learning = useLearningStore((state) => state.learning);
  return <LevelPath levels={levels} unlockedIds={getUnlockedLevelIds(learning, levels)} progress={learning.lessonProgress} />;
}
