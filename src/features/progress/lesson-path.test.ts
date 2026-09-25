import { describe, expect, it } from "vitest";
import type { Level } from "@/features/curriculum/schema";
import { buildLessonPath, countCrowns, pathOffset, previousLessonIds } from "./lesson-path";
import { emptyLearningState } from "./model";

const level = {
  id: "n1",
  unites: [
    { id: "u1", titre: "Unité 1", lecons: [{ id: "l1", titre: "Leçon 1" }, { id: "l2", titre: "Leçon 2" }] },
    { id: "u2", titre: "Unité 2", lecons: [{ id: "l3", titre: "Leçon 3" }] },
  ],
} as unknown as Level;

describe("buildLessonPath", () => {
  it("starts a new learner on the first lesson with the test locked", () => {
    const path = buildLessonPath(level, emptyLearningState());
    expect(path.units.flatMap((unit) => unit.lessons.map((lesson) => lesson.status))).toEqual(["current", "locked", "locked"]);
    expect(path.units[1].lessons[0].position).toBe(3);
    expect(path.test.status).toBe("locked");
    expect(path).toMatchObject({ completed: 0, total: 3 });
  });

  it("marks done lessons with their score and points at the first incomplete one, even out of order", () => {
    const state = { ...emptyLearningState(), lessonProgress: { l1: { completed: true, score: 0.9, attempts: 1 }, l3: { completed: true, score: 1, attempts: 1 } } };
    const lessons = buildLessonPath(level, state).units.flatMap((unit) => unit.lessons);
    expect(lessons.map((lesson) => lesson.status)).toEqual(["done", "current", "done"]);
    expect(lessons[0].score).toBe(0.9);
  });

  it("opens the test once every lesson is done, then shows it passed", () => {
    const done = { completed: true, score: 1, attempts: 1 };
    const state = { ...emptyLearningState(), lessonProgress: { l1: done, l2: done, l3: done } };
    expect(buildLessonPath(level, state).test.status).toBe("available");
    const passed = { ...state, levelTests: { n1: { bestScore: 0.85, passed: true } } };
    expect(buildLessonPath(level, passed).test).toEqual({ status: "passed", bestScore: 0.85 });
  });
});

describe("previousLessonIds", () => {
  it("lists the lessons before a lesson across units", () => {
    expect(previousLessonIds(level, "l3")).toEqual(["l1", "l2"]);
    expect(previousLessonIds(level, "l1")).toEqual([]);
  });
});

describe("countCrowns", () => {
  it("counts passed level tests only", () => {
    const state = { ...emptyLearningState(), levelTests: { n0: { bestScore: 1, passed: true }, n1: { bestScore: 0.5, passed: false } } };
    expect(countCrowns(state, [{ id: "n0" }, { id: "n1" }, { id: "n2" }])).toBe(1);
  });
});

describe("pathOffset", () => {
  it("winds back and forth and repeats", () => {
    expect([1, 2, 3, 5, 7, 9].map(pathOffset)).toEqual([0, 2.75, 4, 0, -4, 0]);
  });
});
