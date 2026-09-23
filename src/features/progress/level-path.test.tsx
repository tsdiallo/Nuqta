import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { LevelPath } from "./level-path";

const levels = [
  { id: "n0", niveau: 0, titre: "Découverte", description: "Commencer", prerequis: [], objectifs: [], unites: [], test_de_passage: { titre: "Test", seuil: 0.8, nombre_questions: 10, types: ["qcm" as const] } },
  { id: "n1", niveau: 1, titre: "ب ت ث", description: "Trois lettres", prerequis: ["n0"], objectifs: [], unites: [], test_de_passage: { titre: "Test", seuil: 0.8, nombre_questions: 10, types: ["qcm" as const] } },
];

describe("LevelPath", () => {
  it("marks a level locked when its prerequisite is not passed", () => {
    render(<LevelPath levels={levels} unlockedIds={["n0"]} progress={{}} />);
    expect(screen.getByRole("link", { name: /niveau 1/i })).toHaveAttribute("aria-disabled", "true");
  });
});
