import raw from "../../../public/data/curriculum_arabe.json";
import { describe, expect, it } from "vitest";
import { buildCurriculumIndex } from "./indexer";
import { parseCurriculum } from "./schema";

describe("curriculum", () => {
  it("indexes the supplied curriculum exactly", () => {
    const index = buildCurriculumIndex(parseCurriculum(raw));

    expect(index.levels).toHaveLength(15);
    expect(index.units.size).toBe(47);
    expect(index.lessons.size).toBe(50);
    expect(index.exercises.size).toBe(361);
    expect(index.letterEntries).toHaveLength(62);
  });

  it("accepts an exercise without optional propositions", () => {
    const copy = structuredClone(raw);
    delete copy.niveaux[0].unites[0].lecons[0].exercices[0].propositions;

    expect(() => parseCurriculum(copy)).not.toThrow();
  });
});
