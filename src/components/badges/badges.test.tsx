import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { computeBadges } from "@/features/progress/badges";
import { emptyLearningState } from "@/features/progress/model";
import { useLearningStore } from "@/stores/use-learning-store";
import { BadgeGrid } from "./badge-grid";
import { BadgeUnlockNotifier } from "./badge-unlock-notifier";

describe("BadgeGrid", () => {
  it("shows earned badges and the progress of locked ones", () => {
    const state = emptyLearningState();
    state.lessonProgress = { l1: { completed: true, score: 0.8, attempts: 1 } };
    state.gamification = { xp: 0, bestCombo: 4, skills: {} };
    render(<BadgeGrid badges={computeBadges(state)} />);
    const section = screen.getByRole("region", { name: "Badges" });
    expect(within(section).getByText(`1 / ${computeBadges(state).length}`)).toBeVisible();
    expect(within(section).getByRole("listitem", { name: /^Premiers pas, obtenu/ })).toBeVisible();
    expect(within(section).getByRole("listitem", { name: /^Combo parfait, 4 sur 10/ })).toBeVisible();
  });
});

describe("BadgeUnlockNotifier", () => {
  const initial = useLearningStore.getState();
  afterEach(() => {
    vi.useRealTimers();
    act(() => { useLearningStore.setState(initial, true); });
  });

  it("announces badges earned after load, not the ones already owned", async () => {
    const owned = emptyLearningState();
    owned.levelTests = { n0: { bestScore: 1, passed: true } };
    act(() => { useLearningStore.setState({ learning: owned, hydrated: true }); });
    render(<BadgeUnlockNotifier />);
    expect(screen.queryByText("Nouveau badge !")).not.toBeInTheDocument();

    act(() => { useLearningStore.setState({ learning: { ...owned, lessonProgress: { l1: { completed: true, score: 1, attempts: 1 } } } }); });
    expect(screen.getAllByText("Nouveau badge !")).toHaveLength(1);
    expect(screen.getByText("Premiers pas")).toBeVisible();
    expect(screen.queryByText("Première couronne")).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Fermer" }));
    expect(screen.getByText("Sans faute")).toBeVisible();
  });

  it("hides the announcement after a few seconds", () => {
    vi.useFakeTimers();
    act(() => { useLearningStore.setState({ learning: emptyLearningState(), hydrated: true }); });
    render(<BadgeUnlockNotifier />);
    act(() => { useLearningStore.setState({ learning: { ...emptyLearningState(), gamification: { xp: 0, bestCombo: 10, skills: {} } } }); });
    expect(screen.getByText("Combo parfait")).toBeVisible();
    act(() => { vi.advanceTimersByTime(5000); });
    expect(screen.queryByText("Combo parfait")).not.toBeInTheDocument();
  });
});
