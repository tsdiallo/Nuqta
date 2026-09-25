import { describe, expect, it } from "vitest";
import raw from "../../../public/data/curriculum_arabe.json";
import { parseCurriculum, type Level } from "@/features/curriculum/schema";
import { emptyLearningState } from "@/features/progress/model";
import { availableWritingItems, collectWritingItems, MIN_ITEMS } from "./items";
import { normalizeArabic } from "./compare";

const levels = parseCurriculum(raw).niveaux;
const items = collectWritingItems(levels);

describe("collectWritingItems", () => {
  it("takes every item from the curriculum, vocalized and without duplicates", () => {
    expect(items.length).toBeGreaterThan(150);
    const keys = items.map((item) => normalizeArabic(item.ar, "required"));
    expect(new Set(keys).size).toBe(keys.length);
    expect(items.every((item) => /[ً-ْ]/.test(item.ar))).toBe(true);
  });

  it("reads letter examples and reading exercises", () => {
    const level = {
      unites: [{ lecons: [{ id: "l1", lettres: [{ id: "lettre_ba", exemples: [{ ar: "بَاب", fr: "bâb" }] }], exercices: [{ id: "e1", type: "lecture", arabe: "بَ", reponse: "ba" }, { id: "e2", type: "lecture", arabe: "بَاب", reponse: "bâb" }, { id: "e3", type: "qcm", arabe: "تَ" }] }] }],
    } as unknown as Level;
    expect(collectWritingItems([level])).toEqual([
      { id: "lettre_ba:exemple:0", ar: "بَاب", hint: "bâb", lessonId: "l1" },
      { id: "e1", ar: "بَ", hint: "ba", lessonId: "l1" },
    ]);
  });
});

describe("availableWritingItems", () => {
  it("gives a new learner the first lesson with enough words", () => {
    const available = availableWritingItems(items, emptyLearningState());
    expect(available.length).toBeGreaterThanOrEqual(MIN_ITEMS);
    expect(new Set(available.map((item) => item.lessonId)).size).toBe(1);
  });

  it("uses only studied lessons once there are enough", () => {
    const done = { completed: true, score: 1, attempts: 1 };
    const state = { ...emptyLearningState(), lessonProgress: { n1u3l1: done } };
    const available = availableWritingItems(items, state);
    expect(available.length).toBeGreaterThanOrEqual(MIN_ITEMS);
    expect(available.every((item) => item.lessonId === "n1u3l1")).toBe(true);
  });
});
