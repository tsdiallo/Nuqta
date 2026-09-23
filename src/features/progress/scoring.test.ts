import { describe, expect, it } from "vitest";
import type { Exercise } from "@/features/curriculum/schema";
import { scoreExercise } from "./scoring";

const qcm: Exercise = {
  id: "e1",
  type: "qcm",
  consigne: "Choisis.",
  question: "Combien de lettres ?",
  propositions: ["24", "28"],
  reponse: "28",
};

describe("scoreExercise", () => {
  it("scores an exact supplied answer", () => {
    expect(scoreExercise(qcm, "28")).toMatchObject({ correct: true, points: 1, weight: 1 });
  });

  it("does not erase Arabic harakat while comparing", () => {
    expect(scoreExercise({ ...qcm, reponse: "بَ" }, "ب").correct).toBe(false);
  });
});
