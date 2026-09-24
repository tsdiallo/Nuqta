import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { emptyLearningState } from "./model";

const mocked = vi.hoisted(() => ({ learning: undefined as ReturnType<typeof emptyLearningState> | undefined }));

vi.mock("@/stores/use-learning-store", () => ({
  useLearningStore: (selector: (state: { learning: ReturnType<typeof emptyLearningState>; storageMode: "persistent" }) => unknown) => selector({ learning: mocked.learning!, storageMode: "persistent" }),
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
