import type { Exercise } from "@/features/curriculum/schema";

export type ExerciseResult = {
  exerciseId: string;
  correct: boolean;
  points: number;
  weight: number;
  errorTags: string[];
  skipped?: boolean;
  reviewFront?: string;
  reviewBack?: string;
};

export function exerciseWeight(exercise: Exercise): number {
  return exercise.type === "tracage" ? 2 : 1;
}

function normalizeAnswer(value: unknown): string {
  if (typeof value === "string") return value.trim().toLocaleLowerCase("fr");
  return JSON.stringify(value);
}

export function scoreExercise(exercise: Exercise, answer: unknown): ExerciseResult {
  if (typeof answer === "object" && answer !== null && "skipped" in answer && answer.skipped === true) {
    return { exerciseId: exercise.id, correct: true, points: 0, weight: 0, errorTags: [], skipped: true };
  }
  if (exercise.type === "tracage" && typeof answer === "object" && answer !== null && "passed" in answer) {
    const correct = answer.passed === true;
    return { exerciseId: exercise.id, correct, points: correct ? 1 : 0, weight: exerciseWeight(exercise), errorTags: correct ? [] : [`trace:${exercise.id}`] };
  }
  const expected = exercise.reponse ?? exercise.reponses;
  const correct = normalizeAnswer(answer) === normalizeAnswer(expected);
  return {
    exerciseId: exercise.id,
    correct,
    points: correct ? 1 : 0,
    weight: exerciseWeight(exercise),
    errorTags: correct ? [] : [`exercise:${exercise.id}`],
  };
}
