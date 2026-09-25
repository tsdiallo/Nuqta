import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { LevelPath } from "./level-path";

const levels = [
  { id: "n0", niveau: 0, titre: "Découverte", description: "Commencer", prerequis: [], objectifs: [], unites: [], test_de_passage: { titre: "Test", seuil: 0.8, nombre_questions: 10, types: ["qcm" as const] } },
  { id: "n1", niveau: 1, titre: "Alphabet — ب ت ث", description: "Trois lettres", prerequis: ["n0"], objectifs: [], unites: [], test_de_passage: { titre: "Test", seuil: 0.8, nombre_questions: 10, types: ["qcm" as const] } },
];

describe("LevelPath", () => {
  it("marks a level locked when its prerequisite is not passed", () => {
    render(<LevelPath levels={levels} unlockedIds={["n0"]} progress={{}} />);
    expect(screen.getByRole("link", { name: /niveau 1/i })).toHaveAttribute("aria-disabled", "true");
  });

  it("isolates the Arabic run without changing the accessible title", () => {
    render(<LevelPath levels={levels} unlockedIds={["n0", "n1"]} progress={{}} />);
    const link = screen.getByRole("link", { name: "Niveau 1 Alphabet — ب ت ث" });
    const arabic = link.querySelector("bdi");
    expect(arabic).toHaveAttribute("dir", "rtl");
    expect(arabic).toHaveAttribute("lang", "ar");
    expect(arabic).toHaveTextContent("ب ت ث");
  });

  it("crowns passed levels and highlights the level in progress", () => {
    render(<LevelPath levels={levels} unlockedIds={["n0", "n1"]} progress={{}} passedIds={["n0"]} />);
    expect(screen.getByRole("link", { name: /niveau 0/i })).toHaveTextContent("couronne obtenue");
    expect(screen.getByRole("link", { name: /niveau 1/i })).toHaveTextContent("En cours");
    expect(screen.getByRole("link", { name: /niveau 0/i })).not.toHaveTextContent("En cours");
  });
});

