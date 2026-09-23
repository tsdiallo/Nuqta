import { describe, expect, it } from "vitest";
import { resolveArabicVoice } from "./player";

describe("Arabic audio", () => {
  it("prefers an Arabic voice without depending on its vendor name", () => {
    const voices = [{ lang: "fr-FR", name: "French" }, { lang: "ar-SA", name: "Arabic" }] as SpeechSynthesisVoice[];
    expect(resolveArabicVoice(voices)?.lang).toBe("ar-SA");
  });

  it("returns undefined when no Arabic voice exists", () => {
    expect(resolveArabicVoice([{ lang: "fr-FR" } as SpeechSynthesisVoice])).toBeUndefined();
  });
});
