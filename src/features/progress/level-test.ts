import type { Exercise, Level } from "@/features/curriculum/schema";
import { exerciseWeight, type ExerciseResult } from "./scoring";
import { PASS_THRESHOLD } from "./model";
import { shuffle } from "@/features/session/random";

function hashSeed(seed: string) {
  let hash = 2166136261;
  for (const char of seed) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
  return hash >>> 0;
}

function randomFrom(seed: string) {
  let state = hashSeed(seed) || 1;
  return () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 4294967296;
  };
}

export function buildLevelTest(level: Level, seed: string): Exercise[] {
  const allowed = new Set(level.test_de_passage.types);
  const candidates = level.unites.flatMap((unit) => unit.lecons).flatMap((lesson) => lesson.exercices).filter((exercise) => allowed.has(exercise.type));
  const random = randomFrom(`${level.id}:${seed}`);
  return shuffle(candidates, random).slice(0, Math.min(level.test_de_passage.nombre_questions, candidates.length));
}

export function calculateLevelScore(results: ExerciseResult[]) {
  const totalWeight = results.reduce((sum, result) => sum + result.weight, 0);
  const earned = results.reduce((sum, result) => sum + result.points * result.weight, 0);
  const score = totalWeight === 0 ? 0 : earned / totalWeight;
  return {
    score,
    passed: score >= PASS_THRESHOLD,
    weakTags: [...new Set(results.flatMap((result) => result.errorTags))],
  };
}

// A pass test must not get easier by skipping: a skipped exercise counts as a failure at full weight.
export function penalizeSkipped(results: ExerciseResult[], exercises: Exercise[]): ExerciseResult[] {
  return results.map((result) => {
    if (!result.skipped) return result;
    const exercise = exercises.find((candidate) => candidate.id === result.exerciseId);
    return { ...result, correct: false, points: 0, weight: exercise ? exerciseWeight(exercise) : 1, errorTags: [`exercise:${result.exerciseId}`] };
  });
}
