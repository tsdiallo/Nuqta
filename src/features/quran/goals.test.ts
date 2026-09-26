import { describe, expect, it } from "vitest";
import { dailyGoal, daysBetween, goalStatus, goalStreak, recordReading, spanGoal, spanProgress } from "./goals";
import type { QuranReading } from "@/features/storage/types";

const empty: QuranReading = { verses: [], days: {}, today: { day: "", verses: [] } };
const surahs = Array.from({ length: 114 }, (_, index) => ({ n: index + 1, name: `S${index + 1}`, verses: index === 17 ? 110 : 5 }));
const at = (day: number, hour = 10) => new Date(2026, 8, day, hour);

describe("Quran goals", () => {
  it("counts a verse once overall and once per day", () => {
    let reading = recordReading(empty, "18:1", at(25));
    reading = recordReading(reading, "18:1", at(25, 20));
    reading = recordReading(reading, "18:2", at(25));
    reading = recordReading(reading, "18:1", at(26));
    expect(reading.verses).toEqual(["18:1", "18:2"]);
    expect(reading.days).toEqual({ "2026-09-25": 2, "2026-09-26": 1 });
    expect(reading.today).toEqual({ day: "2026-09-26", verses: ["18:1"] });
  });

  it("keeps a limited reading history", () => {
    const reading = recordReading({ ...empty, days: { "2025-01-01": 4 } }, "1:1", at(26));
    expect(Object.keys(reading.days)).toEqual(["2026-09-26"]);
  });

  it("counts the days in a row with the daily goal met, today or up to yesterday", () => {
    const reading = { ...empty, days: { "2026-09-23": 5, "2026-09-24": 6, "2026-09-25": 5, "2026-09-26": 2 } };
    expect(goalStreak(reading, 5, at(26))).toBe(3);
    expect(goalStreak({ ...reading, days: { ...reading.days, "2026-09-26": 5 } }, 5, at(26))).toBe(4);
    expect(goalStreak(reading, 5, at(28))).toBe(0);
  });

  it("measures a span of surahs with the verses heard and written", () => {
    const goal = spanGoal(78, 80, 90, at(1));
    expect(goal).toMatchObject({ kind: "span", first: 78, last: 80, start: "2026-09-01", end: "2026-11-29" });
    expect(daysBetween("2026-09-01", "2026-11-29")).toBe(89);
    const progress = spanProgress(goal as Extract<typeof goal, { kind: "span" }>, { reading: { ...empty, verses: ["78:1", "79:5", "1:1"] }, written: ["80:2", "78:1"] }, surahs);
    expect(progress).toEqual({ done: 3, total: 15 });
  });

  it("describes a goal with its pace, its streak or its completion", () => {
    const quran = { reading: { ...empty, verses: ["18:1"], days: { "2026-09-26": 1 } }, written: [] };
    expect(goalStatus(spanGoal(18, 18, 30, at(26)), quran, surahs, at(26))).toMatchObject({ title: "S18", done: 1, total: 110, complete: false, detail: "≈ 4 versets par jour d’ici le 25 octobre" });
    expect(goalStatus(spanGoal(78, 114, 90, at(26)), quran, surahs, at(26)).title).toBe("Juz ʿAmma");
    expect(goalStatus({ id: "x", kind: "span", first: 18, last: 18, start: "2026-08-01", end: "2026-08-30" }, quran, surahs, at(26)).detail).toContain("passée · 109 versets restants");
    expect(goalStatus(dailyGoal(5), quran, surahs, at(26))).toMatchObject({ title: "5 versets par jour", done: 1, total: 5, complete: false });
    expect(goalStatus(dailyGoal(1), quran, surahs, at(26))).toMatchObject({ complete: true, detail: "Fait pour aujourd’hui" });
    const full = { reading: { ...empty, verses: ["1:1", "1:2", "1:3", "1:4", "1:5"] }, written: [] };
    expect(goalStatus(spanGoal(1, 1, 7, at(26)), full, surahs, at(26))).toMatchObject({ complete: true, detail: "Objectif atteint" });
  });
});
