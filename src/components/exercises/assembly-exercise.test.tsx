import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import type { Exercise } from "@/features/curriculum/schema";
import { AssemblyExercise } from "./assembly-exercise";

const exercise: Exercise = { id: "a", type: "composition", consigne: "Touchez les lettres dans l’ordre.", question: "Formez le mot « bâb »." };

it("builds the word tile by tile, supports undo and repeated tiles", async () => {
  const user = userEvent.setup();
  const onAnswer = vi.fn();
  render(<AssemblyExercise exercise={exercise} tiles={["ا", "بَ", "ت", "بَ"]} onAnswer={onAnswer} disabled={false} />);
  expect(screen.getByRole("button", { name: "Vérifier le mot" })).toBeDisabled();

  const [firstBa, secondBa] = screen.getAllByRole("button", { name: "Lettre بَ" });
  await user.click(firstBa);
  await user.click(screen.getByRole("button", { name: "Lettre ت" }));
  expect(screen.getByRole("group", { name: "Mot formé" })).toHaveTextContent("بَت");
  await user.click(screen.getByRole("button", { name: "Retirer la dernière lettre" }));
  expect(screen.getByRole("button", { name: "Lettre ت" })).toBeEnabled();

  await user.click(screen.getByRole("button", { name: "Lettre ا" }));
  await user.click(secondBa);
  expect(firstBa).toBeDisabled();
  await user.click(screen.getByRole("button", { name: "Vérifier le mot" }));
  expect(onAnswer).toHaveBeenCalledWith("بَابَ");
});
