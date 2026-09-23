import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { Exercise } from "@/features/curriculum/schema";
import raw from "../../../public/data/curriculum_arabe.json";
import { parseCurriculum } from "@/features/curriculum/schema";
import { buildChoiceOptions, ExerciseRunner } from "./exercise-runner";

const fixtureQcm: Exercise = {
  id: "n0u1l1e3",
  type: "qcm",
  consigne: "La langue arabe possède un alphabet de 28 lettres.",
  question: "Combien de lettres compte l'alphabet arabe ?",
  propositions: ["24", "26", "28"],
  reponse: "28",
  explication: "L'alphabet arabe est composé de 28 lettres.",
};

describe("ExerciseRunner", () => {
  it("gives every curriculum audio exercise an answerable choice", () => {
    const lessons = parseCurriculum(raw).niveaux.flatMap((level) => level.unites).flatMap((unit) => unit.lecons);
    for (const lesson of lessons) for (const exercise of lesson.exercices.filter((entry) => entry.type === "ecoute_audio")) {
      const choices = exercise.propositions?.length ? exercise.propositions : buildChoiceOptions(exercise, lesson.exercices);
      if (exercise.reponse !== undefined) expect(choices).toContain(String(exercise.reponse));
      else expect(choices).toEqual([]);
    }
  });
  it("includes the final answer when completing a sequence", async () => {
    const user = userEvent.setup();
    const onComplete = vi.fn();
    render(<ExerciseRunner exercises={[fixtureQcm]} onComplete={onComplete} retryMistakes={false} />);

    await user.click(screen.getByRole("button", { name: "28" }));
    await user.click(screen.getByRole("button", { name: /continuer/i }));

    expect(onComplete).toHaveBeenCalledWith([
      expect.objectContaining({ exerciseId: fixtureQcm.id, correct: true }),
    ]);
  });

  it("shows the supplied explanation after a wrong answer and retries it", async () => {
    const user = userEvent.setup();
    render(<ExerciseRunner exercises={[fixtureQcm]} onComplete={vi.fn()} />);

    await user.click(screen.getByRole("button", { name: "24" }));
    expect(screen.getByText(fixtureQcm.explication ?? "")).toBeVisible();
    await user.click(screen.getByRole("button", { name: /continuer/i }));

    expect(screen.getByText(fixtureQcm.question)).toBeVisible();
  });
});
