import { describe, expect, it } from "vitest";
import raw from "../../../public/data/curriculum_arabe.json";
import { parseCurriculum } from "./schema";
import { buildLessonSlides } from "./lesson-content";

const lessons = parseCurriculum(raw).niveaux.flatMap((level) => level.unites).flatMap((unit) => unit.lecons);

describe("lesson teaching content", () => {
  it("builds at least one meaningful teaching slide for every lesson", () => {
    for (const lesson of lessons) {
      const slides = buildLessonSlides(lesson);
      expect(slides.length, lesson.id).toBeGreaterThan(0);
      expect(slides.every((slide) => slide.title.trim().length > 0 && slide.body.trim().length > 0), lesson.id).toBe(true);
    }
  });

  it("teaches letter identity, pronunciation, forms and examples before practice", () => {
    const lesson = lessons.find((entry) => entry.id === "n1u1l1")!;
    const letterSlide = buildLessonSlides(lesson).find((slide) => slide.kind === "letter" && slide.arabic === "ب");
    expect(letterSlide).toMatchObject({ title: "bâ'", arabic: "ب" });
    expect(letterSlide?.body).toContain("b");
    expect(letterSlide?.forms).toBeDefined();
  });

  it("turns rules, explanations and answers into learnable concept content", () => {
    const lesson = lessons.find((entry) => entry.id === "n0u1l1")!;
    const text = buildLessonSlides(lesson).map((slide) => `${slide.title} ${slide.body} ${slide.example ?? ""}`).join(" ");
    expect(text).toContain("droite à gauche");
    expect(text).toContain("28 lettres");
  });
});
