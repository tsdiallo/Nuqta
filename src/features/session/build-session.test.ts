import { describe, expect, it } from "vitest";
import raw from "../../../public/data/curriculum_arabe.json";
import { parseCurriculum } from "@/features/curriculum/schema";
import { buildLessonSession } from "./build-session";

const curriculum = parseCurriculum(raw);
const lessons = curriculum.niveaux.flatMap((level) => level.unites).flatMap((unit) => unit.lecons);
const lesson = lessons.find((entry) => entry.id === "n0u2l1")!;

function seeded(seed: number) {
  let state = seed;
  return () => ((state = (state * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}

describe("buildLessonSession", () => {
  it("keeps ten-letter discovery sessions bounded while tracing every letter", () => {
    const session = buildLessonSession(lesson, seeded(11));

    expect(session.filter((step) => step.stage === "discover")).toHaveLength(10);
    expect(session.filter((step) => step.skill === "trace" && step.stage !== "challenge")).toHaveLength(10);
    expect(session.length).toBeLessThanOrEqual(24);
    expect(session.at(-1)?.stage).toBe("challenge");
    expect(session.filter((step) => step.stage === "challenge")).toHaveLength(4);
    expect(session.slice(-4).every((step) => step.stage === "challenge")).toBe(true);
    expect(session.slice(0, -4).every((step) => step.stage !== "challenge")).toBe(true);
    expect(new Set(session.map((step) => step.id)).size).toBe(session.length);
    expect(new Set(session.flatMap((step) => step.skill ?? [])).has("trace")).toBe(true);
    expect(new Set(session.slice(-4).flatMap((step) => step.skill ?? [])).size).toBeGreaterThanOrEqual(3);
  });

  it("introduces each letter before its scored tasks and separates traces", () => {
    const session = buildLessonSession(lesson, seeded(19));
    for (const step of session.filter((candidate) => candidate.letter && candidate.stage !== "discover")) {
      const discoverIndex = session.findIndex((candidate) => candidate.id === `${lesson.id}:${step.letter!.id}:discover`);
      expect(discoverIndex).toBeGreaterThanOrEqual(0);
      expect(discoverIndex).toBeLessThan(session.indexOf(step));
    }
    for (let index = 0; index < session.length - 2; index += 1) {
      expect(session.slice(index, index + 3).every((step) => step.skill === "trace")).toBe(false);
    }
  });

  it("varies optional practice while keeping the mandatory set", () => {
    const first = buildLessonSession(lesson, seeded(3));
    const second = buildLessonSession(lesson, seeded(97));
    const body = (items: typeof first) => items.filter((step) => step.stage !== "challenge");
    const mandatory = (items: typeof first) => body(items).filter((step) => step.stage === "discover" || step.skill === "trace").map((step) => step.id).sort();
    const optional = (items: typeof first) => items.filter((step) => step.stage !== "discover" && step.skill !== "trace").map((step) => step.id);

    expect(mandatory(first)).toEqual(mandatory(second));
    expect(optional(first)).not.toEqual(optional(second));
  });

  it("supports one-, two-, three-, eight-, and ten-letter lessons", () => {
    for (const count of [1, 2, 3, 8, 10]) {
      const candidate = lessons.find((entry) => entry.lettres.length === count)!;
      const session = buildLessonSession(candidate, seeded(count));
      expect(session.filter((step) => step.skill === "trace" && step.stage !== "challenge")).toHaveLength(count);
      expect(session.length).toBeLessThanOrEqual(24);
      expect(session.filter((step) => step.stage === "challenge")).toHaveLength(4);
      expect(session.slice(-4).every((step) => step.stage === "challenge")).toBe(true);
    }
  });

  it("never selects an unanswerable legacy placeholder", () => {
    for (const candidate of lessons.filter((entry) => entry.lettres.length > 0)) {
      const session = buildLessonSession(candidate, seeded(41));
      for (const step of session.filter((entry) => entry.stage !== "discover")) {
        const interactive = step.exercise?.type === "tracage" || step.exercise?.type === "appariement" || (step.choices?.length ?? 0) > 0;
        expect(interactive, step.id).toBe(true);
        if (step.exercise?.type !== "tracage" && step.exercise?.type !== "appariement") expect(typeof step.answer, step.id).toBe("string");
      }
    }
  });

  it("returns no generated session for conceptual lessons", () => {
    const conceptual = lessons.find((entry) => entry.lettres.length === 0)!;
    expect(buildLessonSession(conceptual, seeded(1))).toEqual([]);
  });

  it("keeps an exact contiguous four-item challenge across every letter lesson and seed", () => {
    for (const candidate of lessons.filter((entry) => entry.lettres.length > 0)) {
      for (const seed of [1, 7, 41, 99]) {
        const session = buildLessonSession(candidate, seeded(seed));
        expect(session.filter((step) => step.stage === "challenge"), `${candidate.id} seed ${seed}`).toHaveLength(4);
        expect(session.slice(-4).every((step) => step.stage === "challenge"), `${candidate.id} seed ${seed}`).toBe(true);
        expect(session.slice(0, -4).every((step) => step.stage !== "challenge"), `${candidate.id} seed ${seed}`).toBe(true);
      }
    }
  });

  it("keeps at least one answerable expert-curated exercise in every final challenge", () => {
    for (const candidate of lessons.filter((entry) => entry.lettres.length > 0)) {
      const challenge = buildLessonSession(candidate, seeded(17)).slice(-4);
      expect(challenge.some((step) => step.id.includes(":curated:")), candidate.id).toBe(true);
    }
  });

  it("can select every curated interaction type and varies its challenge position", () => {
    const selectedTypes = new Set<string>();
    const selectedPositions = new Set<number>();

    for (const candidate of lessons.filter((entry) => entry.lettres.length > 0)) {
      for (let seed = 1; seed <= 32; seed += 1) {
        const challenge = buildLessonSession(candidate, seeded(seed)).slice(-4);
        const curatedIndex = challenge.findIndex((step) => step.id.includes(":curated:"));
        if (curatedIndex >= 0) {
          selectedPositions.add(curatedIndex);
          selectedTypes.add(challenge[curatedIndex].exercise!.type);
        }
      }
    }

    expect([...selectedTypes]).toEqual(expect.arrayContaining(["qcm", "appariement", "tracage"]));
    expect(selectedPositions.size).toBeGreaterThan(1);
  });

  it("mixes a dictation and a word assembly into the final challenge, never into the body", () => {
    for (const candidate of lessons.filter((entry) => entry.lettres.some((letter) => letter.exemples.length > 0))) {
      const session = buildLessonSession(candidate, seeded(candidate.lettres.length + 5));
      const variants = session.filter((step) => step.variant);
      expect(variants.every((step) => step.stage === "challenge")).toBe(true);
      expect(variants.map((step) => step.variant).sort()).toEqual(["assembly", "dictation"]);
    }
  });

  it("never repeats a step id, even when a lesson mixes a letter and its emphatic twin", () => {
    for (const candidate of lessons.filter((entry) => entry.lettres.length > 0)) {
      const session = buildLessonSession(candidate, seeded(7));
      expect(new Set(session.map((step) => step.id)).size).toBe(session.length);
      const discovered = session.filter((step) => step.stage === "discover").map((step) => step.letter!.lettre).sort();
      expect(discovered).toEqual(candidate.lettres.map((letter) => letter.lettre).sort());
    }
  });
});

