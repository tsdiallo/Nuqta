import { describe, expect, it } from "vitest";
import { nextSpeed, verseAfter } from "./recitation";

describe("verseAfter", () => {
  it("repeats, continues or stops", () => {
    expect(verseAfter(3, 7, { repeat: true, continuous: true })).toBe(3);
    expect(verseAfter(3, 7, { repeat: false, continuous: true })).toBe(4);
    expect(verseAfter(7, 7, { repeat: false, continuous: true })).toBeNull();
    expect(verseAfter(3, 7, { repeat: false, continuous: false })).toBeNull();
  });
});

describe("nextSpeed", () => {
  it("cycles through the three speeds", () => {
    expect([nextSpeed(0.75), nextSpeed(1), nextSpeed(1.25)]).toEqual([1, 1.25, 0.75]);
  });
});
