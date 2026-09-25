import { describe, expect, it } from "vitest";
import { buildWritingSession } from "./session";

const items = ["بَ", "تَ", "ثَ", "جَ", "حَ", "خَ"].map((ar, index) => ({ id: `i${index}`, ar, hint: "", lessonId: "l" }));

describe("buildWritingSession", () => {
  it("copies four words, then writes the same four from dictation", () => {
    const steps = buildWritingSession(items, () => 0.3);
    expect(steps).toHaveLength(8);
    expect(steps.slice(0, 4).every((step) => step.mode === "copy")).toBe(true);
    expect(steps.slice(4).every((step) => step.mode === "dictation")).toBe(true);
    const ids = (from: number, to: number) => steps.slice(from, to).map((step) => step.item.id).sort();
    expect(ids(4, 8)).toEqual(ids(0, 4));
    expect(new Set(steps.map((step) => step.id)).size).toBe(8);
  });

  it("works with fewer words than a full session", () => {
    expect(buildWritingSession(items.slice(0, 2))).toHaveLength(4);
  });
});
