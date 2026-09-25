import { describe, expect, it } from "vitest";
import { emptyLearningState } from "@/features/progress/model";
import { serializeLearningExport } from "./export";

describe("learning export", () => {
  it("exports a versioned, parseable snapshot", () => {
    const json = serializeLearningExport(emptyLearningState(), new Date("2026-09-23T08:00:00Z"));
    expect(JSON.parse(json)).toMatchObject({ version: 3, exportedAt: "2026-09-23T08:00:00.000Z", lessonProgress: {}, levelTests: {}, srsCards: {}, profile: { firstName: null, onboardingSeen: false }, activity: { days: {}, frozenDays: [], freezes: 0 } });
  });
});
