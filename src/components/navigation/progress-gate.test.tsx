import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { emptyLearningState } from "@/features/progress/model";

const mocked = vi.hoisted(() => ({ learning: undefined as ReturnType<typeof emptyLearningState> | undefined }));
vi.mock("@/stores/use-learning-store", () => ({
  useLearningStore: (selector: (state: { learning: ReturnType<typeof emptyLearningState>; hydrated: boolean }) => unknown) => selector({ learning: mocked.learning!, hydrated: true }),
}));

import { ProgressGate } from "./progress-gate";

const done = { completed: true, score: 1, attempts: 1 };
const gate = () => render(<ProgressGate prerequisiteIds={[]} requiredLessonIds={["l1", "l2"]} openLessonId="l3"><p>Contenu de la leçon</p></ProgressGate>);

describe("ProgressGate lesson order", () => {
  beforeEach(() => { mocked.learning = emptyLearningState(); });

  it("locks a lesson until the previous ones are done", () => {
    mocked.learning!.lessonProgress = { l1: done };
    gate();
    expect(screen.getByRole("heading", { name: "Étape encore verrouillée" })).toBeVisible();
    expect(screen.queryByText("Contenu de la leçon")).not.toBeInTheDocument();
  });

  it("opens it once they are", () => {
    mocked.learning!.lessonProgress = { l1: done, l2: done };
    gate();
    expect(screen.getByText("Contenu de la leçon")).toBeVisible();
  });

  it("keeps an already completed lesson open", () => {
    mocked.learning!.lessonProgress = { l3: done };
    gate();
    expect(screen.getByText("Contenu de la leçon")).toBeVisible();
  });
});
