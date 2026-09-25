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
  it("stops retrying an exercise after the maximum number of attempts", async () => {
    const user = userEvent.setup();
    const onComplete = vi.fn();
    render(<ExerciseRunner exercises={[fixtureQcm]} onComplete={onComplete} />);
    for (let attempt = 1; attempt <= 3; attempt += 1) {
      expect(screen.getByText(`${attempt}/${attempt}`)).toBeVisible();
      await user.click(screen.getByRole("button", { name: "24" }));
      await user.click(screen.getByRole("button", { name: "Continuer" }));
    }
    expect(onComplete).toHaveBeenCalledOnce();
    expect(onComplete.mock.calls[0][0]).toHaveLength(3);
  });

  it("resets exercise state when the same exercise comes back for a retry", async () => {
    const user = userEvent.setup();
    const matching: Exercise = { id: "match", type: "appariement", consigne: "Associe", question: "Relie", reponses: [{ lettre: "ب", translitteration: "b" }, { lettre: "ت", translitteration: "t" }] };
    render(<ExerciseRunner exercises={[matching]} onComplete={vi.fn()} />);
    await user.selectOptions(screen.getByRole("combobox", { name: "Association pour ب" }), "t");
    await user.selectOptions(screen.getByRole("combobox", { name: "Association pour ت" }), "b");
    await user.click(screen.getByRole("button", { name: "Vérifier les associations" }));
    await user.click(screen.getByRole("button", { name: "Continuer" }));

    expect(screen.getByText("2/2")).toBeVisible();
    expect(screen.getByRole("combobox", { name: "Association pour ب" })).toHaveValue("");
    expect(screen.getByRole("button", { name: "Vérifier les associations" })).toBeDisabled();
  });

  it("gives every curriculum audio exercise an answerable choice", () => {
    const lessons = parseCurriculum(raw).niveaux.flatMap((level) => level.unites).flatMap((unit) => unit.lecons);
    for (const lesson of lessons) for (const exercise of lesson.exercices.filter((entry) => entry.type === "ecoute_audio")) {
      const choices = exercise.propositions?.length ? exercise.propositions : buildChoiceOptions(exercise, lesson.exercices);
      expect(exercise.reponse).toBeTypeOf("string");
      expect(choices).toContain(String(exercise.reponse));
      expect(choices?.length).toBeGreaterThanOrEqual(2);
    }
  });

  it("builds scored choices for a lesson with one listening exercise", async () => {
    const user = userEvent.setup();
    const exercise = {
      id: "listen",
      type: "ecoute_audio",
      reponse: "ن",
      audio: "audio/lettres/nun.mp3",
      consigne: "Écoute",
      question: "Quelle lettre ?",
    } satisfies Exercise;

    const choices = buildChoiceOptions(exercise, [exercise]);
    expect(choices).toEqual(expect.arrayContaining(["ن"]));
    expect(choices?.length).toBeGreaterThanOrEqual(2);

    render(<ExerciseRunner exercises={[exercise]} onComplete={vi.fn()} retryMistakes={false} />);
    await user.click(screen.getByRole("button", { name: "ن" }));

    expect(screen.getByRole("status")).toHaveTextContent("Bonne réponse !");
    expect(screen.queryByText("Continuer sans notation")).not.toBeInTheDocument();
  });

  it("varies the correct position in generated listening choices", () => {
    const positions = ["listen-a", "listen-b", "listen-c", "listen-d"].map((id) => {
      const exercise = { id, type: "ecoute_audio", reponse: "ن", consigne: "Écoute", question: "Quelle lettre ?" } satisfies Exercise;
      return buildChoiceOptions(exercise, [exercise])?.indexOf("ن");
    });

    expect(new Set(positions).size).toBeGreaterThan(1);
    expect(positions.some((position) => position !== 0)).toBe(true);
  });

  it("isolates Arabic runs inside mixed exercise copy", () => {
    const exercise = { ...fixtureQcm, id: "mixed", question: "Que signifie السَّلَامُ عَلَيْكُمْ ?" };
    render(<ExerciseRunner exercises={[exercise]} onComplete={vi.fn()} />);

    const heading = screen.getByRole("heading", { name: /Que signifie/ });
    expect(heading).toHaveTextContent(exercise.question);
    expect(heading.querySelector("bdi")).toHaveAttribute("lang", "ar");
    expect(heading.querySelector("bdi")).toHaveAttribute("dir", "rtl");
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

  it("labels skipped feedback as non-scored instead of correct", async () => {
    const user = userEvent.setup();
    const skippedExercise = { ...fixtureQcm, id: "skipped", propositions: undefined, reponse: undefined, explication: "Ne doit pas apparaître" };
    render(<ExerciseRunner exercises={[skippedExercise]} onComplete={vi.fn()} retryMistakes={false} />);

    await user.click(screen.getByRole("button", { name: "Continuer sans notation" }));

    expect(screen.getByRole("status")).toHaveTextContent("Exercice non noté");
    expect(screen.getByRole("status")).not.toHaveTextContent("Bonne réponse !");
    expect(screen.getByRole("status")).not.toHaveTextContent(skippedExercise.explication);
  });
});
