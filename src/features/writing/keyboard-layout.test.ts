import { describe, expect, it } from "vitest";
import raw from "../../../public/data/curriculum_arabe.json";
import { parseCurriculum } from "@/features/curriculum/schema";
import { collectWritingItems } from "./items";
import { KEYBOARD_CHARS, KEYBOARD_ROWS } from "./keyboard-layout";

describe("Nuqta keyboard", () => {
  it("can type every character of every writing item", () => {
    const missing = new Set<string>();
    for (const item of collectWritingItems(parseCurriculum(raw).niveaux)) {
      for (const char of Array.from(item.ar.normalize("NFC"))) if (char !== " " && !KEYBOARD_CHARS.has(char)) missing.add(`${char} U+${char.codePointAt(0)?.toString(16)} (${item.ar})`);
    }
    expect([...missing]).toEqual([]);
  });

  it("has no duplicate key", () => {
    const chars = KEYBOARD_ROWS.flat().map((key) => key.char);
    expect(new Set(chars).size).toBe(chars.length);
  });
});
