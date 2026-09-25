import { describe, expect, it } from "vitest";
import { emptyLearningState } from "@/features/progress/model";
import { buildReminderCalendar, shouldRemind } from "./reminder";

const at = (hours: number, minutes = 0) => new Date(2026, 8, 25, hours, minutes);
const withReminder = (enabled: boolean, time = "19:00", days: Record<string, number> = {}) => {
  const state = emptyLearningState();
  state.preferences.reminder = { enabled, time };
  state.activity.days = days;
  return state;
};

describe("shouldRemind", () => {
  it("reminds after the chosen time when nothing was practiced today", () => {
    expect(shouldRemind(withReminder(true), at(19, 0))).toBe(true);
    expect(shouldRemind(withReminder(true), at(18, 59))).toBe(false);
  });

  it("stays quiet once today counts, or when disabled", () => {
    expect(shouldRemind(withReminder(true, "19:00", { "2026-09-25": 0 }), at(21))).toBe(false);
    expect(shouldRemind(withReminder(true, "19:00", { "2026-09-24": 30 }), at(21))).toBe(true);
    expect(shouldRemind(withReminder(false), at(21))).toBe(false);
  });
});

describe("buildReminderCalendar", () => {
  it("creates a daily event at the chosen local time, with an alert", () => {
    const ics = buildReminderCalendar("07:30", new Date(2026, 8, 25, 12));
    expect(ics.startsWith("BEGIN:VCALENDAR\r\n")).toBe(true);
    expect(ics).toContain("\r\nDTSTART:20260925T073000\r\n");
    expect(ics).toContain("\r\nRRULE:FREQ=DAILY\r\n");
    expect(ics).toContain("\r\nBEGIN:VALARM\r\n");
    expect(ics.split("\r\n").every((line) => !line.includes("\n"))).toBe(true);
  });

  it("refuses an invalid time", () => {
    expect(() => buildReminderCalendar("7h", new Date())).toThrow();
  });
});
