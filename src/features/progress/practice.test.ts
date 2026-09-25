import { describe, expect, it } from "vitest";
import type { Letter } from "@/features/curriculum/schema";
import { emptyLearningState } from "./model";
import { selectPracticeLetters } from "./practice";

const letter = (id: string) => ({ id, lettre: id, nom: id, translitteration: id, formes: {}, exemples: [] }) as unknown as Letter;

describe("selectPracticeLetters", () => {
  it("picks the weakest practiced letters, without duplicates", () => {
    const state = { ...emptyLearningState(), mastery: { a: 0.9, b: 0.2, c: 0.5, d: 0.4 } };
    const letters = [letter("a"), letter("b"), letter("b"), letter("c"), letter("d"), letter("e")];
    expect(selectPracticeLetters(state, letters).map((entry) => entry.id)).toEqual(["b", "d", "c"]);
  });

  it("returns nothing before any letter lesson", () => {
    expect(selectPracticeLetters(emptyLearningState(), [letter("a")])).toEqual([]);
  });
});
