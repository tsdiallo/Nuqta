import type { Curriculum, Exercise, Lesson, Letter, Level, Unit } from "./schema";

export type CurriculumIndex = {
  levels: Level[];
  units: Map<string, Unit>;
  lessons: Map<string, Lesson>;
  exercises: Map<string, Exercise>;
  letterEntries: Letter[];
};

export function buildCurriculumIndex(curriculum: Curriculum): CurriculumIndex {
  const units = new Map<string, Unit>();
  const lessons = new Map<string, Lesson>();
  const exercises = new Map<string, Exercise>();
  const letterEntries: Letter[] = [];

  for (const level of curriculum.niveaux) {
    for (const unit of level.unites) {
      units.set(unit.id, unit);
      for (const lesson of unit.lecons) {
        lessons.set(lesson.id, lesson);
        letterEntries.push(...lesson.lettres);
        for (const exercise of lesson.exercices) exercises.set(exercise.id, exercise);
      }
    }
  }

  return { levels: curriculum.niveaux, units, lessons, exercises, letterEntries };
}
