import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { ReactNode } from "react";
import type { Exercise } from "@/features/curriculum/schema";

vi.mock("next/dynamic", () => ({
  default: (_loader: unknown, options: { loading: () => ReactNode }) => options.loading,
}));

import { ExerciseRunner } from "./exercise-runner";

describe("ExerciseRunner trace loading boundary", () => {
  it("shows an accessible fixed-height loader only for a trace exercise", () => {
    const trace = {
      id: "trace",
      type: "tracage",
      consigne: "Trace",
      question: "Trace ج",
      arabe: "ج",
    } satisfies Exercise;

    const { unmount } = render(<ExerciseRunner exercises={[trace]} onComplete={vi.fn()} />);
    expect(screen.getByText("Chargement du tracé…")).toBeVisible();
    expect(screen.queryByLabelText("Zone de tracé")).not.toBeInTheDocument();

    unmount();
    render(<ExerciseRunner exercises={[{ ...trace, id: "choice", type: "qcm", propositions: ["ج"], reponse: "ج" }]} onComplete={vi.fn()} />);
    expect(screen.queryByText("Chargement du tracé…")).not.toBeInTheDocument();
  });
});
