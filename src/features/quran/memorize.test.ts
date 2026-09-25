import { describe, expect, it } from "vitest";
import { maskWord, nextMaskLevel } from "./memorize";

describe("maskWord", () => {
  const word = "ٱلْحَمْدُ";
  it("hides more at each level, keeping the text whole", () => {
    expect(maskWord(word, 0, 0)).toEqual({ shown: word, hidden: "" });
    expect(maskWord(word, 0, 1)).toEqual({ shown: word, hidden: "" });
    expect(maskWord(word, 1, 1)).toEqual({ shown: "", hidden: word });
    const firstLetter = maskWord(word, 0, 2);
    expect(firstLetter.shown).toBe("ٱ");
    expect(firstLetter.shown + firstLetter.hidden).toBe(word);
    expect(maskWord(word, 0, 3)).toEqual({ shown: "", hidden: word });
  });

  it("cycles through the levels", () => {
    expect([nextMaskLevel(0), nextMaskLevel(3)]).toEqual([1, 0]);
  });
});
