import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { LessonPath } from "./lesson-path-view";
import type { LevelPathModel } from "./lesson-path";

const path = (test: LevelPathModel["test"]): LevelPathModel => ({
  units: [
    { id: "u1", title: "Les premières lettres", lessons: [{ id: "l1", title: "Alif", position: 1, status: "done", score: 0.9 }, { id: "l2", title: "Ba ب", position: 2, status: "current" }] },
    { id: "u2", title: "Suite", lessons: [{ id: "l3", title: "Ta", position: 3, status: "locked" }] },
  ],
  test,
  completed: 1,
  total: 3,
});

describe("LessonPath", () => {
  it("renders units and lesson nodes with their status", () => {
    render(<LessonPath levelId="n1" path={path({ status: "locked" })} />);
    expect(screen.getByText("1/3 leçons terminées")).toBeVisible();
    const unit = screen.getByRole("region", { name: "Les premières lettres" });
    expect(within(unit).getByRole("link", { name: "Leçon 1 : Alif, terminée" })).toHaveAttribute("href", "/lecon/l1");
    expect(within(unit).getByText("90 %")).toBeVisible();
    const current = screen.getByRole("link", { name: "Leçon 2 : Ba ب, leçon en cours" });
    expect(current).toHaveAttribute("aria-current", "step");
    expect(within(current).getByText("Commencer")).toBeVisible();
    const locked = screen.getByRole("link", { name: "Leçon 3 : Ta, verrouillée" });
    expect(locked).toHaveAttribute("aria-disabled", "true");
    expect(locked).not.toHaveAttribute("href");
  });

  it("keeps the test locked until every lesson is done", () => {
    render(<LessonPath levelId="n1" path={path({ status: "locked" })} />);
    expect(screen.getByRole("group", { name: "Test de passage, verrouillé" })).toBeVisible();
    expect(screen.queryByRole("link", { name: /Test de passage/ })).not.toBeInTheDocument();
  });

  it("links to an available test and shows the crown once passed", () => {
    const { rerender } = render(<LessonPath levelId="n1" path={path({ status: "available" })} />);
    expect(screen.getByRole("link", { name: "Test de passage, disponible" })).toHaveAttribute("href", "/test/n1");
    rerender(<LessonPath levelId="n1" path={path({ status: "passed", bestScore: 0.85 })} />);
    expect(screen.getByRole("link", { name: "Test de passage, couronne obtenue" })).toBeVisible();
    expect(screen.getByText("Couronne obtenue · meilleur score 85 %")).toBeVisible();
  });
});
