"use client";

import type { Level } from "@/features/curriculum/schema";
import { Crown } from "lucide-react";
import { getUnlockedLevelIds } from "./model";
import { countCrowns } from "./lesson-path";
import { LevelPath } from "./level-path";
import { useLearningStore } from "@/stores/use-learning-store";

export function PathClient({ levels }: { levels: Level[] }) {
  const learning = useLearningStore((state) => state.learning);
  const passedIds = levels.filter((level) => learning.levelTests[level.id]?.passed).map((level) => level.id);
  return (
    <>
      <p className="mt-5 inline-flex items-center gap-2 rounded-xl bg-surface px-3 py-2 text-sm font-semibold"><Crown size={18} className="text-saffron" fill="currentColor" aria-hidden />{countCrowns(learning, levels)} / {levels.length} couronnes</p>
      <LevelPath levels={levels} unlockedIds={getUnlockedLevelIds(learning, levels)} progress={learning.lessonProgress} passedIds={passedIds} />
    </>
  );
}
