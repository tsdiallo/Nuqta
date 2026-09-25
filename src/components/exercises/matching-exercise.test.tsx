import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import type { Exercise } from "@/features/curriculum/schema";
import { MatchingExercise } from "./matching-exercise";

it("submits the learner's selected associations", async () => {
  const user = userEvent.setup();
  const onAnswer = vi.fn();
  const exercise: Exercise = { id: "match", type: "appariement", consigne: "Associe", question: "Relie", reponses: [{ lettre: "ب", translitteration: "b" }, { lettre: "ت", translitteration: "t" }] };
  render(<MatchingExercise exercise={exercise} onAnswer={onAnswer} disabled={false} />);
  await user.selectOptions(screen.getByRole("combobox", { name: "Association pour ب" }), "t");
  await user.selectOptions(screen.getByRole("combobox", { name: "Association pour ت" }), "b");
  await user.click(screen.getByRole("button", { name: "Vérifier les associations" }));
  expect(onAnswer).toHaveBeenCalledWith([{ lettre: "ب", translitteration: "t" }, { lettre: "ت", translitteration: "b" }]);
});

it("does not list the options in the same order as the rows", () => {
  const exercise: Exercise = { id: "match", type: "appariement", consigne: "Associe", question: "Relie", reponses: [{ lettre: "ب", translitteration: "b" }, { lettre: "ت", translitteration: "t" }, { lettre: "ث", translitteration: "th" }] };
  render(<MatchingExercise exercise={exercise} onAnswer={vi.fn()} disabled={false} random={() => 0} />);
  const options = screen.getByRole("combobox", { name: "Association pour ب" }).querySelectorAll("option:not([value=''])");
  expect([...options].map((option) => option.getAttribute("value"))).toEqual(["t", "th", "b"]);
});
