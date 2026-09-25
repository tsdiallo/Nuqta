import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Level } from "@/features/curriculum/schema";
import type { SrsCard } from "@/features/srs/model";
import { emptyLearningState } from "./model";

const mocked = vi.hoisted(() => ({ learning: undefined as ReturnType<typeof emptyLearningState> | undefined }));

vi.mock("@/stores/use-learning-store", () => ({
  useLearningStore: (selector: (state: { learning: ReturnType<typeof emptyLearningState>; storageMode: "persistent"; hydrated: boolean }) => unknown) => selector({ learning: mocked.learning!, storageMode: "persistent", hydrated: true }),
}));

import { HomeDashboard } from "./home-dashboard";

describe("HomeDashboard greeting", () => {
  beforeEach(() => { mocked.learning = emptyLearningState(); });

  it("greets the locally configured learner", () => {
    mocked.learning!.profile = { firstName: "Aïcha", onboardingSeen: true };
    render(<HomeDashboard levels={[]} />);
    expect(screen.getByRole("heading", { name: "Bonjour, Aïcha" })).toBeVisible();
  });

  it("uses a neutral greeting when the name was skipped", () => {
    mocked.learning!.profile = { firstName: null, onboardingSeen: true };
    render(<HomeDashboard levels={[]} />);
    expect(screen.getByRole("heading", { name: "Bonjour" })).toBeVisible();
    expect(screen.queryByText(/Thomas/)).not.toBeInTheDocument();
  });
});

describe("HomeDashboard daily loop", () => {
  const levels = [{ id: "n0", prerequis: [], unites: [{ id: "u", titre: "U", lecons: [{ id: "l0", titre: "Le sens de lecture", lettres: [], exercices: [] }, { id: "l1", titre: "Les lettres ب ت ث", lettres: [], exercices: [] }] }] }] as unknown as Level[];

  beforeEach(() => {
    mocked.learning = emptyLearningState();
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 8, 25, 12));
  });
  afterEach(() => { vi.useRealTimers(); });

  it("shows the streak, the daily goal and the real next lesson", () => {
    mocked.learning!.lessonProgress = { l0: { completed: true, score: 1, attempts: 1 } };
    mocked.learning!.activity = { days: { "2026-09-23": 20, "2026-09-24": 10, "2026-09-25": 15 }, frozenDays: [], freezes: 1 };
    render(<HomeDashboard levels={levels} />);
    expect(screen.getByText("jours de série")).toBeVisible();
    expect(screen.getByText("3")).toBeVisible();
    expect(screen.getByText("Série validée aujourd’hui")).toBeVisible();
    expect(screen.getByText("1 gel de série")).toBeVisible();
    expect(screen.getByRole("progressbar", { name: "Objectif du jour" })).toHaveAttribute("aria-valuenow", "15");
    expect(screen.getByText("15 / 20 XP")).toBeVisible();
    expect(screen.getByRole("link", { name: /Continuer/ })).toHaveAttribute("href", "/lecon/l1");
    expect(screen.getByRole("link", { name: /Continuer/ })).toHaveTextContent("Les lettres ب ت ث");
  });

  it("links to due reviews and offers practice once letters were studied", () => {
    mocked.learning!.mastery = { lettre_b: 0.4 };
    mocked.learning!.srsCards = { a: { id: "a", due: "2026-09-24T00:00:00.000Z" } as SrsCard, b: { id: "b", due: "2026-09-20T00:00:00.000Z" } as SrsCard };
    render(<HomeDashboard levels={levels} />);
    expect(screen.getByRole("link", { name: /2 cartes à réviser/ })).toHaveAttribute("href", "/revisions");
    expect(screen.getByRole("link", { name: /Entraînement/ })).toHaveAttribute("href", "/entrainement");
  });

  it("stays honest for a brand-new learner", () => {
    render(<HomeDashboard levels={levels} />);
    expect(screen.getByText("Pratiquez pour lancer une série")).toBeVisible();
    expect(screen.getByText("Aucune carte pour l’instant")).toBeVisible();
    expect(screen.queryByRole("link", { name: /Entraînement/ })).not.toBeInTheDocument();
  });
});
