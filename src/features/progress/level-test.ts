import type { Exercise, Level } from "@/features/curriculum/schema";
import type { ExerciseResult } from "./scoring";
import { PASS_THRESHOLD } from "./model";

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
  return [...candidates].sort(() => random() - 0.5).slice(0, Math.min(level.test_de_passage.nombre_questions, candidates.length));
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
