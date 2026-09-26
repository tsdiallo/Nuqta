import { describe, expect, it } from "vitest";
import { nextRepeat, nextSpeed, repeatLabel, verseAfter } from "./recitation";

describe("verseAfter", () => {
  it("recites a verse as many times as asked, then continues or stops", () => {
    expect(verseAfter(3, 7, { repeat: 3, continuous: true }, 1)).toBe(3);
    expect(verseAfter(3, 7, { repeat: 3, continuous: true }, 2)).toBe(3);
    expect(verseAfter(3, 7, { repeat: 3, continuous: true }, 3)).toBe(4);
    expect(verseAfter(3, 7, { repeat: 1, continuous: true })).toBe(4);
    expect(verseAfter(7, 7, { repeat: 1, continuous: true })).toBeNull();
    expect(verseAfter(3, 7, { repeat: 1, continuous: false })).toBeNull();
  });

  it("repeats forever with 0", () => {
    expect(verseAfter(3, 7, { repeat: 0, continuous: true }, 99)).toBe(3);
  });
});

describe("cycling controls", () => {
  it("cycles repeats and speeds", () => {
    expect([nextRepeat(1), nextRepeat(10), nextRepeat(0)]).toEqual([3, 0, 1]);
    expect([repeatLabel(0), repeatLabel(5)]).toEqual(["∞", "×5"]);
    expect([nextSpeed(0.5), nextSpeed(1.25)]).toEqual([0.75, 0.5]);
  });
});
