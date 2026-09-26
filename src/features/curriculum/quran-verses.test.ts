import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import raw from "../../../public/data/curriculum_arabe.json";
import { buildCurriculumIndex } from "./indexer";
import { parseCurriculum } from "./schema";
import { normalizeArabicSearch } from "@/features/quran/search";

const index = buildCurriculumIndex(parseCurriculum(raw));
const exercises = [...index.exercises.values()];
const read = (path: string) => JSON.parse(readFileSync(join(process.cwd(), "public/data/quran", path), "utf8"));
const verse = (key: string) => {
  const [surah, number] = key.split(":").map(Number);
  return (read(`sourates/${String(surah).padStart(3, "0")}.json`) as { verses: { words: string[]; fr: string }[] }).verses[number - 1];
};

describe("Quranic verses in the curriculum", () => {
  it("take their Arabic and meaning from the imported text", () => {
    const quranic = exercises.filter((exercise) => exercise.coran);
    expect(quranic.map((exercise) => exercise.coran)).toEqual(["1:6", "112:1", "1:1", "1:2", "1:3", "1:4", "1:5", "1:6", "112:1", "112:2", "112:3", "112:4"]);
    for (const exercise of quranic) {
      const imported = verse(exercise.coran!);
      expect(exercise.arabe).toBe(imported.words.join(" "));
      expect(exercise.explication).toContain(imported.fr);
    }
  });

  it("are never typed by hand elsewhere: no text of the curriculum contains a whole verse", () => {
    const search = read("recherche.json") as { surahs: [string, string][][] };
    // Verses of three words or more: shorter ones (« طه », « الم ») are also plain letters or phrases.
    // The Simple Clean text opens the first verse of each surah (but 1 and 9) with the basmala.
    const basmala = normalizeArabicSearch("بسم الله الرحمن الرحيم") + " ";
    const verses = search.surahs.flat().map(([ar]) => normalizeArabicSearch(ar)).map((text) => (text.startsWith(basmala) ? text.slice(basmala.length) : text)).filter((text) => text.split(" ").length >= 3);
    const typed = [
      ...exercises.flatMap((exercise) => [exercise.coran ? undefined : exercise.arabe, exercise.question, exercise.explication, exercise.consigne]),
      ...index.letterEntries.flatMap((letter) => letter.exemples.map((example) => example.ar)),
    ].filter((text): text is string => Boolean(text)).map((text) => ` ${normalizeArabicSearch(text)} `);
    expect(typed.filter((text) => verses.some((verse) => text.includes(` ${verse} `)))).toEqual([]);
  });
});
