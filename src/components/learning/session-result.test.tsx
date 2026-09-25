import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { SessionResult } from "./session-result";

describe("SessionResult", () => {
  it("summarizes score, rewards, skills, and next actions", async () => {
    const onContinue = vi.fn();
    const onRetry = vi.fn();
    render(<SessionResult summary={{
      total: 8, answered: 8, correct: 6, score: 0.75, mistakes: 2, combo: 0, bestCombo: 4, xp: 64, fastAnswers: 3, retryCounts: {},
      skills: { listen: { correct: 2, total: 2 }, trace: { correct: 1, total: 2 }, recognize: { correct: 1, total: 1 }, form: { correct: 1, total: 2 }, read: { correct: 1, total: 1 } },
    }} onContinue={onContinue} onRetry={onRetry} />);

    expect(screen.getByRole("heading", { name: "Leçon terminée !" })).toBeVisible();
    expect(screen.getByText("75 %")).toBeVisible();
    expect(screen.getByText("64 XP")).toBeVisible();
    expect(screen.getByText("Série 4")).toBeVisible();
    expect(screen.getByText("2 à revoir")).toBeVisible();
    expect(screen.getByText("⚡ 3 réponses rapides · bonus inclus")).toBeVisible();
    for (const label of ["Écouter", "Tracer", "Reconnaître", "Choisir la forme", "Lire"]) expect(screen.getByText(label)).toBeVisible();

    await userEvent.click(screen.getByRole("button", { name: "Continuer le parcours" }));
    await userEvent.click(screen.getByRole("button", { name: "Refaire le défi" }));
    expect(onContinue).toHaveBeenCalledOnce();
    expect(onRetry).toHaveBeenCalledOnce();
  });
});
