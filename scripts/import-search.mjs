// Search text for the whole Quran, in one file loaded on the first search:
// - the Arabic of each verse in Tanzil's « Simple Clean » script (usual spelling, no vowels),
//   so a word typed on an ordinary keyboard is found; it is shown verbatim with its notice;
// - the French translation of Hamidullah, copied from the surah files already imported.
// Output: public/data/quran/recherche.json. Checks: 6236 verses in order, the same verse
// counts as the imported surahs, no empty text, and the Tanzil copyright block kept.
// Usage: node scripts/import-search.mjs (after scripts/import-quran.mjs)
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";

const TEXT_URL = "https://tanzil.net/pub/download/index.php?quranType=simple-clean&outType=txt-2&agree=true";
const DATA = new URL("../public/data/quran/", import.meta.url);

function assert(condition, message) {
  if (!condition) throw new Error(`Integrity check failed: ${message}`);
}

const response = await fetch(TEXT_URL);
assert(response.ok, `download ${response.status}`);
const raw = await response.text();
const license = raw.split("\n").filter((line) => line.startsWith("#")).join("\n");
assert(license.includes("Tanzil Quran Text (Simple Clean") && license.includes("CHANGING IT IS NOT ALLOWED"), "Tanzil copyright block");

const index = JSON.parse(await readFile(new URL("index.json", DATA), "utf8"));
const lines = raw.split("\n").filter((line) => /^\d+\|\d+\|/.test(line));
assert(lines.length === 6236, `6236 verses, got ${lines.length}`);

const checksum = createHash("sha256");
const surahs = [];
let cursor = 0;
for (const summary of index.surahs) {
  const file = JSON.parse(await readFile(new URL(`sourates/${String(summary.n).padStart(3, "0")}.json`, DATA), "utf8"));
  assert(file.verses.length === summary.verses, `surah ${summary.n} file`);
  const verses = [];
  for (let verse = 1; verse <= summary.verses; verse += 1) {
    const [surah, number, text] = lines[cursor].split("|");
    cursor += 1;
    assert(Number(surah) === summary.n && Number(number) === verse, `order at ${surah}:${number}, expected ${summary.n}:${verse}`);
    assert(text.trim().length > 0 && file.verses[verse - 1].fr.trim().length > 0, `text of ${surah}:${number}`);
    checksum.update(`${surah}:${number}|${text}\n`);
    verses.push([text, file.verses[verse - 1].fr]);
  }
  surahs.push(verses);
}
assert(cursor === lines.length, "every verse used");

const output = {
  source: { name: "Tanzil Project, Simple Clean 1.1", url: "https://tanzil.net", license, translation: "Muhammad Hamidullah (fr.hamidullah, via tanzil.net)" },
  checksum: checksum.digest("hex"),
  surahs,
};
await writeFile(new URL("recherche.json", DATA), JSON.stringify(output));
console.log(`recherche.json: ${lines.length} verses, sha256 ${output.checksum}`);
