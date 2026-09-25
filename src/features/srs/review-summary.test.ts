import { describe, expect, it } from "vitest";
import type { SrsCard } from "./model";
import { formatUntil, summarizeReviews } from "./review-summary";

const card = (due: string) => ({ id: due, due }) as SrsCard;

describe("summarizeReviews", () => {
  it("counts due cards and finds the next upcoming one", () => {
    const now = new Date("2026-09-25T10:00:00Z");
    const summary = summarizeReviews([card("2026-09-25T09:00:00Z"), card("2026-09-25T10:00:00Z"), card("2026-09-27T00:00:00Z"), card("2026-09-26T00:00:00Z")], now);
    expect(summary.due).toBe(2);
    expect(summary.nextDue?.toISOString()).toBe("2026-09-26T00:00:00.000Z");
  });

  it("has nothing upcoming without cards", () => {
    expect(summarizeReviews([], new Date())).toEqual({ due: 0, nextDue: null });
  });
});

describe("formatUntil", () => {
  const now = new Date(2026, 8, 25, 10, 0);
  it("words hours, tomorrow and later days", () => {
    expect(formatUntil(new Date(2026, 8, 25, 10, 20), now)).toBe("dans moins d’une heure");
    expect(formatUntil(new Date(2026, 8, 25, 13, 0), now)).toBe("dans 3 h");
    expect(formatUntil(new Date(2026, 8, 26, 8, 0), now)).toBe("demain");
    expect(formatUntil(new Date(2026, 8, 29, 8, 0), now)).toBe("dans 4 jours");
  });
});
