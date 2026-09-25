import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import raw from "../../../public/data/curriculum_arabe.json";
import { parseCurriculum } from "@/features/curriculum/schema";
import { buildLessonSession } from "@/features/session/build-session";
import { wordTiles } from "@/features/session/assembly";
import type { LearningStep } from "@/features/session/types";
import type { TraceEvaluation } from "@/features/trace/evaluate";

vi.mock("next/dynamic", () => ({
  default: () => function TraceStub({ onAnswer }: { onAnswer(value: TraceEvaluation): void }) {
    return <button type="button" onClick={() => onAnswer({ passed: true, reversed: false, missingStrokes: 0, score: 1 })}>Valider le tracé test</button>;
  },
}));

import { buildReviewContent, LearningSession } from "./learning-session";

const curriculum = parseCurriculum(raw);
const sourceLesson = curriculum.niveaux.flatMap((level) => level.unites).flatMap((unit) => unit.lecons).find((entry) => entry.id === "n6u1l1")!;
const matchingExercise = curriculum.niveaux.flatMap((level) => level.unites).flatMap((unit) => unit.lecons).flatMap((entry) => entry.exercices).find((exercise) => exercise.type === "appariement")!;
const lesson = { ...sourceLesson, exercices: [] };

function seeded(seed: number) {
  let state = seed;
  return () => ((state = (state * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}

async function answerCorrectly(user: ReturnType<typeof userEvent.setup>, step: LearningStep) {
  if (step.skill === "trace") return user.click(screen.getByRole("button", { name: "Valider le tracé test" }));
  if (step.variant === "assembly") {
    for (const tile of wordTiles(String(step.answer))) {
      await user.click(screen.getAllByRole("button", { name: `Lettre ${tile}` }).find((button) => !(button as HTMLButtonElement).disabled)!);
    }
    return user.click(screen.getByRole("button", { name: "Vérifier le mot" }));
  }
  return user.click(screen.getByRole("button", { name: String(step.answer) }));
}

describe("LearningSession", () => {
  it("builds self-contained review prompts for listening and contextual forms", () => {
    const listen = buildLessonSession(lesson, seeded(8)).find((step) => step.skill === "listen")!;
    const form = buildLessonSession(lesson, seeded(8)).find((step) => step.skill === "form")!;
    expect(buildReviewContent(listen).front).toContain(listen.letter!.nom);
    expect(buildReviewContent(listen).front).not.toBe("Quelle lettre entendez-vous ?");
    expect(buildReviewContent(form).front).toContain(form.exercise!.question!);
    expect(buildReviewContent(form).front).toContain(form.exercise!.arabe!);
  });

  it("turns a failed matching exercise into a self-contained review card", () => {
    const matching = { id: "failed-matching", stage: "challenge" as const, exercise: matchingExercise, answer: matchingExercise.reponses, challenge: true };
    const review = buildReviewContent(matching);
    const pairs = matching.exercise!.reponses as Array<Record<string, string>>;

    for (const pair of pairs) {
      const [left, right] = Object.values(pair);
      expect(review.front).toContain(left);
      expect(review.back).toContain(`${left} ↔ ${right}`);
    }
    expect(review.back).not.toBe("À revoir");
  });

  it("makes discovery and tracing explicit, delays retries, and reports progress", async () => {
    const user = userEvent.setup();
    const onComplete = vi.fn();
    const expected = buildLessonSession(lesson, seeded(5));
    render(<LearningSession lesson={lesson} random={seeded(5)} onComplete={onComplete} />);

    expect(screen.getByRole("heading", { name: "Découvrir" })).toBeVisible();
    expect(screen.getByText(`Étape 1 sur ${expected.length}`)).toBeVisible();
    await user.click(screen.getByRole("button", { name: "J’ai compris" }));

    expect(screen.getByRole("heading", { name: "Écouter" })).toBeVisible();
    await user.click(screen.getByRole("button", { name: String(expected[1].answer) }));
    // An instant first-try answer earns the fast bonus on top of the 10 XP.
    expect(screen.getByText("15 XP")).toBeVisible();
    expect(screen.getByRole("status")).toHaveTextContent("+15 XP · Rapide !");
    await user.click(screen.getByRole("button", { name: "Continuer" }));

    expect(screen.getByRole("heading", { name: "Tracer" })).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Valider le tracé test" }));
    expect(screen.getByRole("status")).toHaveTextContent("Bonne réponse");
    // Tracing is never timed, so no bonus here.
    expect(screen.getByText("25 XP")).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Continuer" }));

    const failed = expected[3];
    const wrong = failed.choices!.find((choice) => choice !== failed.answer)!;
    const originalOrder = screen.getAllByRole("button").filter((button) => failed.choices!.includes(button.textContent ?? "")).map((button) => button.textContent);
    expect(screen.getByTestId("session-step")).toHaveAttribute("data-step-id", failed.id);
    await user.click(screen.getByRole("button", { name: wrong }));
    await user.click(screen.getByRole("button", { name: "Continuer" }));
    expect(screen.getByTestId("session-step")).not.toHaveAttribute("data-step-id", failed.id);

    for (const step of expected.slice(4)) {
      expect(screen.getByTestId("session-step")).toHaveAttribute("data-step-id", step.id);
      if (step.stage === "discover") await user.click(screen.getByRole("button", { name: "J’ai compris" }));
      else await answerCorrectly(user, step);
      if (step.stage === "discover") continue;
      await user.click(screen.getByRole("button", { name: "Continuer" }));
    }

    expect(screen.getByTestId("session-step")).toHaveAttribute("data-step-id", failed.id);
    const retryOrder = screen.getAllByRole("button").filter((button) => failed.choices!.includes(button.textContent ?? "")).map((button) => button.textContent);
    expect(retryOrder).not.toEqual(originalOrder);
    await user.click(screen.getByRole("button", { name: String(failed.answer) }));
    await user.click(screen.getByRole("button", { name: "Continuer" }));
    expect(onComplete).toHaveBeenCalledOnce();
    expect(screen.getByRole("heading", { name: "Leçon terminée !" })).toBeVisible();

    await user.click(screen.getByRole("button", { name: "Refaire le défi" }));
    expect(screen.getByRole("heading", { name: "Défi final" })).toBeVisible();
    expect(onComplete).toHaveBeenCalledOnce();
  });
});
