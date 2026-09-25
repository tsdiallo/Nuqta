import { describe, expect, it } from "vitest";
import raw from "../../../public/data/curriculum_arabe.json";
import { parseCurriculum } from "@/features/curriculum/schema";
import { buildLetterStepPool } from "./letter-step-pool";
import { wordTiles } from "./assembly";

const curriculum = parseCurriculum(raw);
const letterLessons = curriculum.niveaux.flatMap((level) => level.unites).flatMap((unit) => unit.lecons).filter((lesson) => lesson.lettres.length > 0);
const discoveryLessons = letterLessons.filter((lesson) => ["n0u2l1", "n0u2l2", "n0u2l3"].includes(lesson.id));

describe("buildLetterStepPool", () => {
  it("builds every competency for all twenty-eight letters", () => {
    const stagesByLetter = new Map<string, Set<string>>();
    for (const lesson of discoveryLessons) {
      for (const step of buildLetterStepPool(lesson, () => 0.42)) {
        if (!step.letter || step.challenge || step.variant) continue;
        const stages = stagesByLetter.get(step.letter.lettre) ?? new Set<string>();
        stages.add(step.stage);
        stagesByLetter.set(step.letter.lettre, stages);
      }
    }

    expect(stagesByLetter.size).toBe(28);
    const dictated = new Set(discoveryLessons.flatMap((lesson) => buildLetterStepPool(lesson, () => 0.42)).filter((step) => step.variant === "dictation").map((step) => step.letter!.lettre));
    expect(dictated.size).toBe(28);
    for (const stages of stagesByLetter.values()) {
      expect([...stages].sort()).toEqual(["discover", "form", "listen", "read", "recognize", "trace"]);
    }
  });

  it("uses only validated Arabic values and keeps answer lists unambiguous", () => {
    const validatedArabic = new Set(letterLessons.flatMap((lesson) => lesson.lettres).flatMap((letter) => [letter.lettre, ...Object.values(letter.formes), ...letter.exemples.map((example) => example.ar)]));
    // Assembly tiles are pieces of validated words (or validated letters as decoys): generated
    // exercises may recompose the content but never invent an Arabic spelling.
    const validatedTiles = new Set([...validatedArabic].flatMap((value) => [value, ...wordTiles(value)]));
    for (const lesson of discoveryLessons) {
      for (const step of buildLetterStepPool(lesson, () => 0.31)) {
        if (step.variant === "assembly") {
          expect(step.choices!.every((tile) => validatedTiles.has(tile))).toBe(true);
          expect(validatedArabic.has(String(step.answer))).toBe(true);
          expect(wordTiles(String(step.answer)).every((tile) => step.choices!.includes(tile))).toBe(true);
          continue;
        }
        expect(step.choices?.length ?? 0).toBe(step.choices ? new Set(step.choices.map((choice) => choice.trim().normalize("NFC"))).size : 0);
        for (const value of [step.exercise?.arabe, ...(step.choices ?? [])]) {
          if (value && /\p{Script=Arabic}/u.test(value)) expect(validatedArabic.has(value)).toBe(true);
        }
      }
    }
  });

  it("collapses visually equal forms for non-attachable letters", () => {
    const lesson = discoveryLessons.find((entry) => entry.id === "n0u2l1")!;
    const alifForm = buildLetterStepPool(lesson, () => 0.2).find((step) => step.letter?.lettre === "ا" && step.stage === "form")!;

    expect(alifForm.choices).toEqual([...new Set(alifForm.choices)]);
    expect(alifForm.choices).toContain(alifForm.answer);
    expect(alifForm.choices!.length).toBeGreaterThanOrEqual(2);
  });

  it("never offers another visible letter from the example as a recognition distractor", () => {
    for (const lesson of letterLessons) {
      for (const step of buildLetterStepPool(lesson, () => 0.37).filter((entry) => entry.skill === "recognize" && !entry.challenge && entry.exercise?.arabe)) {
        const visibleLetters = new Set(Array.from(step.exercise!.arabe!.normalize("NFD")).filter((value) => /\p{Script=Arabic}/u.test(value) && !/\p{Mark}/u.test(value)));
        for (const choice of step.choices ?? []) {
          if (choice !== step.answer) expect(visibleLetters.has(choice)).toBe(false);
        }
      }
    }
  });

  it("does not mutate the parsed lesson", () => {
    const lesson = discoveryLessons[0];
    const before = structuredClone(lesson);
    buildLetterStepPool(lesson, () => 0.7);
    expect(lesson).toEqual(before);
  });
});
