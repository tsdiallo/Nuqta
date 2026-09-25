import { describe, expect, it } from "vitest";
import type { Level } from "@/features/curriculum/schema";
import type { ExerciseResult } from "./scoring";
import { buildLevelTest, calculateLevelScore, penalizeSkipped } from "./level-test";
import { scoreExercise } from "./scoring";

const results: ExerciseResult[] = [
  { exerciseId: "trace", correct: true, points: 1, weight: 2, errorTags: [] },
  { exerciseId: "a", correct: true, points: 1, weight: 1, errorTags: [] },
  { exerciseId: "b", correct: true, points: 1, weight: 1, errorTags: [] },
  { exerciseId: "c", correct: false, points: 0, weight: 1, errorTags: ["exercise:c"] },
];

const level = {
  id: "n-test",
  niveau: 1,
  titre: "Test",
  description: "Test",
  prerequis: [],
  objectifs: [],
  unites: [{ id: "u", titre: "U", lecons: [{ id: "l", titre: "L", lettres: [], chiffres: [], exercices: [
    { id: "q1", type: "qcm", consigne: "", question: "Q1", reponse: "A" },
    { id: "r1", type: "reconnaissance", consigne: "", question: "R1", reponse: "B" },
    { id: "t1", type: "tracage", consigne: "", question: "T1", reponses: true },
  ] }] }],
  test_de_passage: { titre: "Passage", seuil: 0.8, nombre_questions: 2, types: ["qcm", "tracage"] },
} as Level;

describe("level tests", () => {
  it("passes at exactly 80 percent with trace weighted twice", () => {
    expect(calculateLevelScore(results)).toEqual({ score: 0.8, passed: true, weakTags: ["exercise:c"] });
  });

  it("fails below 80 percent", () => {
    expect(calculateLevelScore([...results, { exerciseId: "d", correct: false, points: 0, weight: 0.01, errorTags: [] }]).passed).toBe(false);
  });

  it("selects only declared exercise types deterministically", () => {
    const first = buildLevelTest(level, "attempt-1");
    const second = buildLevelTest(level, "attempt-1");
    expect(first).toEqual(second);
    expect(first).toHaveLength(2);
    expect(first.every((exercise) => level.test_de_passage.types.includes(exercise.type))).toBe(true);
  });

  it("counts a skipped trace as a failure at full weight", () => {
    const exercises = level.unites[0].lecons[0].exercices;
    const raw = [scoreExercise(exercises[0], "A"), scoreExercise(exercises[1], "B"), scoreExercise(exercises[2], { skipped: true })];
    expect(calculateLevelScore(raw).passed).toBe(true);
    const penalized = calculateLevelScore(penalizeSkipped(raw, exercises));
    expect(penalized.score).toBe(0.5);
    expect(penalized.passed).toBe(false);
    expect(penalized.weakTags).toContain("exercise:t1");
  });
});
