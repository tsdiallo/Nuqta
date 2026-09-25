import type { Level } from "@/features/curriculum/schema";
import type { LearningState } from "@/features/storage/types";

// Inside an unlocked level, lessons open one after another, as on Duolingo: the first
// incomplete lesson is current and the ones after it are locked. Completed lessons always
// stay open, even when an earlier one is not (progress made before this rule existed).
export type LessonNodeStatus = "done" | "current" | "locked";
export type TestNodeStatus = "passed" | "available" | "locked";

export type LessonNode = { id: string; title: string; position: number; status: LessonNodeStatus; score?: number };
export type UnitSection = { id: string; title: string; lessons: LessonNode[] };
export type LevelPathModel = {
  units: UnitSection[];
  test: { status: TestNodeStatus; bestScore?: number };
  completed: number;
  total: number;
};

export function buildLessonPath(level: Level, state: LearningState): LevelPathModel {
  let position = 0;
  let currentAssigned = false;
  let completed = 0;
  const units = level.unites.map((unit): UnitSection => ({
    id: unit.id,
    title: unit.titre,
    lessons: unit.lecons.map((lesson): LessonNode => {
      position += 1;
      const progress = state.lessonProgress[lesson.id];
      if (progress?.completed) {
        completed += 1;
        return { id: lesson.id, title: lesson.titre, position, status: "done", score: progress.score };
      }
      const status: LessonNodeStatus = currentAssigned ? "locked" : "current";
      currentAssigned = true;
      return { id: lesson.id, title: lesson.titre, position, status };
    }),
  }));
  const levelTest = state.levelTests[level.id];
  const testStatus: TestNodeStatus = levelTest?.passed ? "passed" : completed === position ? "available" : "locked";
  return { units, test: { status: testStatus, bestScore: levelTest?.bestScore }, completed, total: position };
}

// Lessons that come before `lessonId` in its level, in path order.
export function previousLessonIds(level: Pick<Level, "unites">, lessonId: string): string[] {
  const ids = level.unites.flatMap((unit) => unit.lecons.map((lesson) => lesson.id));
  return ids.slice(0, Math.max(0, ids.indexOf(lessonId)));
}

// A crown is earned by passing a level's test.
export function countCrowns(state: LearningState, levels: readonly { id: string }[]): number {
  return levels.filter((level) => state.levelTests[level.id]?.passed).length;
}

// Horizontal offsets (in rem) that make consecutive nodes wind like a path.
const WINDING = [0, 2.75, 4, 2.75, 0, -2.75, -4, -2.75];

export function pathOffset(position: number): number {
  return WINDING[(position - 1) % WINDING.length];
}
