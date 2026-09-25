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

describe("Nuqta keyboard and the Quran", () => {
  it("can type every verse once the mushaf reading marks are set aside", async () => {
    const { readFileSync } = await import("node:fs");
    const { normalizeQuranic } = await import("./compare");
    const missing = new Set<string>();
    for (let surah = 1; surah <= 114; surah += 1) {
      const data = JSON.parse(readFileSync(`public/data/quran/sourates/${String(surah).padStart(3, "0")}.json`, "utf8")) as { verses: { words: string[] }[] };
      for (const verse of data.verses) for (const char of normalizeQuranic(verse.words.join(" "), "required")) if (char !== " " && !KEYBOARD_CHARS.has(char)) missing.add(`U+${char.codePointAt(0)?.toString(16)}`);
    }
    expect([...missing]).toEqual([]);
  });
});
