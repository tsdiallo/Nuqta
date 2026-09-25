import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";
import type { Lesson } from "@/features/curriculum/schema";
import { useLearningStore } from "@/stores/use-learning-store";
import { learningSessionReviewErrors, LessonClient } from "./lesson-client";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

const lesson: Lesson = {
  id: "lesson-course-first",
  titre: "Le sens de lecture",
  lettres: [],
  chiffres: [],
  exercices: [{ id: "q1", type: "qcm", consigne: "L'arabe se lit de droite à gauche.", question: "Dans quel sens ?", propositions: ["Gauche", "Droite"], reponse: "Droite", explication: "La lecture commence à droite." }],
};

beforeEach(() => useLearningStore.setState({ hydrated: true }));

it("teaches the lesson before revealing its exercise", async () => {
  const user = userEvent.setup();
  render(<LessonClient lesson={lesson} />);

  expect(screen.getByRole("heading", { name: "Comprendre avant de pratiquer" })).toBeVisible();
  expect(screen.getByText("La lecture commence à droite.")).toBeVisible();
  expect(screen.queryByRole("heading", { name: "Dans quel sens ?" })).not.toBeInTheDocument();

  await user.click(screen.getByRole("button", { name: "Commencer les exercices" }));
  expect(screen.getByRole("heading", { name: "Dans quel sens ?" })).toBeVisible();
  expect(screen.getByRole("button", { name: "Revoir le cours" })).toBeVisible();
});

it("keeps the Arabic prompt and explanation on letter review cards", () => {
  expect(learningSessionReviewErrors([{ exerciseId: "recognize-ba", correct: false, points: 0, weight: 1, errorTags: [], reviewFront: "بَاب", reviewBack: "بَاب contient la lettre bâ'." }])).toEqual([
    { exerciseId: "recognize-ba", front: "بَاب", back: "بَاب contient la lettre bâ'." },
  ]);
});
