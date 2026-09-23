// @vitest-environment node

import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import raw from "../../../public/data/curriculum_arabe.json";
import { parseCurriculum } from "@/features/curriculum/schema";
import { ARABIC_LETTER_AUDIO, letterAudioPath } from "./catalog";

describe("Arabic audio catalog", () => {
  it("provides a non-empty MP3 for every Arabic letter", () => {
    expect(Object.keys(ARABIC_LETTER_AUDIO)).toHaveLength(28);
    expect(letterAudioPath("ش")).toBe("audio/lettres/shin.mp3");

    for (const entry of Object.values(ARABIC_LETTER_AUDIO)) {
      const bytes = readFileSync(join(process.cwd(), "public", entry.path));
      expect(bytes.length, entry.path).toBeGreaterThan(1000);
      const hasId3 = bytes.subarray(0, 3).toString("ascii") === "ID3";
      const hasMpegFrameSync = bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0;
      expect(hasId3 || hasMpegFrameSync, entry.path).toBe(true);
    }
  });

  it("keeps every curriculum audio URL backed by a public file", () => {
    const curriculum = parseCurriculum(raw);
    const paths = curriculum.niveaux.flatMap((level) => level.unites).flatMap((unit) => unit.lecons).flatMap((lesson) => [
      ...lesson.lettres.map((letter) => letter.audio),
      ...lesson.exercices.map((exercise) => exercise.audio),
    ]).filter((path): path is string => Boolean(path));

    expect(paths.length).toBeGreaterThan(0);
    for (const path of new Set(paths)) {
      expect(existsSync(join(process.cwd(), "public", path)), path).toBe(true);
    }
  });
});
