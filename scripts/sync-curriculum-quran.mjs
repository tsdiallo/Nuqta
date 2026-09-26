// The Quranic verses of the curriculum (level 13: Al-Fatiha and Al-Ikhlas; 1:6 and 112:1 in level 12) come from the imported
// Tanzil text, never typed by hand: each exercise names its verse (« coran »), its Arabic is the
// verse's imported text and its meaning Hamidullah's imported translation. The transliteration,
// a reading aid written for the lesson, is kept. Only the lines of those exercises change, so the
// rest of the file keeps its layout; running it again changes nothing.
// Usage: node scripts/sync-curriculum-quran.mjs (after scripts/import-quran.mjs)
import { readFile, writeFile } from "node:fs/promises";

const FILE = new URL("../public/data/curriculum_arabe.json", import.meta.url);
const DATA = new URL("../public/data/quran/sourates/", import.meta.url);
export const CURRICULUM_VERSES = {
  n12u4l1e3: "1:6", n12u4l1e4: "112:1",
  n13u1l1e1: "1:1", n13u1l1e2: "1:2", n13u1l1e3: "1:3", n13u1l1e4: "1:4", n13u1l1e5: "1:5", n13u1l1e6: "1:6",
  n13u2l1e1: "112:1", n13u2l1e2: "112:2", n13u2l1e3: "112:3", n13u2l1e4: "112:4",
};

const surahs = new Map();
async function verse(key) {
  const [surah, number] = key.split(":").map(Number);
  if (!surahs.has(surah)) surahs.set(surah, JSON.parse(await readFile(new URL(`${String(surah).padStart(3, "0")}.json`, DATA), "utf8")));
  const found = surahs.get(surah).verses[number - 1];
  if (!found || found.n !== number) throw new Error(`Verse ${key} not found`);
  return found;
}

const lines = (await readFile(FILE, "utf8")).split("\n");
for (const [id, key] of Object.entries(CURRICULUM_VERSES)) {
  const start = lines.findIndex((line) => line.trim() === `"id": "${id}",`);
  if (start === -1) throw new Error(`Exercise ${id} not found`);
  const indent = lines[start].match(/^\s*/)[0];
  const end = lines.findIndex((line, index) => index > start && line.startsWith(indent.slice(2) + "}"));
  const { words, fr } = await verse(key);
  const text = words.join(" ");
  const field = (name) => lines.findIndex((line, index) => index > start && index < end && line.startsWith(`${indent}"${name}":`));
  const translit = JSON.parse(`{${lines[field("reponse")].trim().replace(/,$/, "")}}`).reponse;
  const set = (name, value) => {
    const index = field(name);
    const comma = lines[index].trimEnd().endsWith(",") ? "," : "";
    lines[index] = `${indent}"${name}": ${JSON.stringify(value)}${comma}`;
  };
  set("arabe", text);
  if (id.startsWith("n13")) set("consigne", "Lis le verset et choisis sa translittération.");
  set("question", "Comment se lit ce verset ?");
  set("explication", `Verset ${key} : ${translit}. Sens (traduction Hamidullah) : ${fr}`);
  if (field("coran") === -1) lines.splice(start + 1, 0, `${indent}"coran": ${JSON.stringify(key)},`);
}
const output = lines.join("\n");
JSON.parse(output);
await writeFile(FILE, output);
console.log(`${Object.keys(CURRICULUM_VERSES).length} curriculum exercises take their verse from the imported text.`);
