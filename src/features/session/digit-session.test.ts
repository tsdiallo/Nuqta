import { describe, expect, it } from "vitest";
import raw from "../../../public/data/curriculum_arabe.json";
import { parseCurriculum } from "@/features/curriculum/schema";
import { buildLessonSession } from "./build-session";

const lessons = parseCurriculum(raw).niveaux.flatMap((level) => level.unites).flatMap((unit) => unit.lecons);
const digitLessons = lessons.filter((lesson) => lesson.chiffres.length > 0);
const seeded = (seed: number) => { let state = seed; return () => ((state = (state * 1664525 + 1013904223) >>> 0) / 2 ** 32); };

describe("digit sessions", () => {
  it("cover the ten digits across two lessons", () => {
    expect(digitLessons.map((lesson) => lesson.chiffres.length)).toEqual([5, 5]);
  });

  for (const lesson of digitLessons) {
    it(`discovers and traces every digit of ${lesson.id}, then ends with a varied challenge`, () => {
      const session = buildLessonSession(lesson, seeded(lesson.chiffres.length + 3));
      const body = session.filter((step) => step.stage !== "challenge");
      const challenge = session.filter((step) => step.stage === "challenge");

      expect(body.filter((step) => step.stage === "discover").map((step) => step.digit!.chiffre).sort()).toEqual(lesson.chiffres.map((digit) => digit.chiffre).sort());
      expect(body.filter((step) => step.skill === "trace").map((step) => step.digit!.chiffre).sort()).toEqual(lesson.chiffres.map((digit) => digit.chiffre).sort());
      expect(session.length).toBeLessThanOrEqual(24);
      expect(challenge).toHaveLength(4);
      expect(challenge.some((step) => step.variant === "dictation")).toBe(true);
      expect(new Set(session.map((step) => step.id)).size).toBe(session.length);
      for (const step of session.filter((candidate) => candidate.choices)) expect(step.choices).toContain(step.answer);
    });
  }

  it("asks to read a two-digit number left to right, with its mirror as the trap", () => {
    const lesson = digitLessons[1];
    const session = buildLessonSession(lesson, seeded(11));
    const number = session.find((step) => step.id.includes(":number:"))!;
    const [tens, units] = [...number.exercise!.arabe!].map((char) => lesson.chiffres.find((digit) => digit.chiffre === char)!.valeur);
    expect(number.answer).toBe(String(tens * 10 + units));
    expect(number.choices).toContain(String(units * 10 + tens));
  });
});
