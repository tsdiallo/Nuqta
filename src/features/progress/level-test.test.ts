import { describe, expect, it } from "vitest";
import type { Level } from "@/features/curriculum/schema";
import type { ExerciseResult } from "./scoring";
import { buildLevelTest, calculateLevelScore } from "./level-test";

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
  unites: [{ id: "u", titre: "U", lecons: [{ id: "l", titre: "L", lettres: [], exercices: [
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
});
