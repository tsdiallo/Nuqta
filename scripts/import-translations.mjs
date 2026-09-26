// French translations of the meanings of the Quran from QuranEnc.com, re-published as its terms
// require: unchanged text and footnotes, publisher, source and version shown, kept up to date.
// Output: public/data/quran/traductions/<key>/<surah>.json, one [text, footnotes] per verse,
// and public/data/quran/traductions/index.json with each translation's provenance.
// Checks: 114 surahs, 6236 verses in order, no empty text.
// Usage: node scripts/import-translations.mjs
import { mkdir, writeFile } from "node:fs/promises";

const API = "https://quranenc.com/api/v1";
const TRANSLATIONS = {
  french_rashid: { id: "maach", name: "Rachid Maach", publisher: "Centre Rowad de traduction (QuranEnc.com)" },
  french_montada: { id: "noor", name: "Noor International Center", publisher: "Noor International Center (QuranEnc.com)" },
};
const OUT = new URL("../public/data/quran/traductions/", import.meta.url);

async function fetchJson(url) {
  for (let attempt = 1; ; attempt += 1) {
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error(`${response.status} ${url}`);
      return await response.json();
    } catch (error) {
      if (attempt === 5) throw error;
      await new Promise((resolve) => setTimeout(resolve, 1000 * 2 ** attempt));
    }
  }
}

function assert(condition, message) {
  if (!condition) throw new Error(`Integrity check failed: ${message}`);
}

const list = (await fetchJson(`${API}/translations/list/fr`)).translations;
const sources = [];
for (const [key, meta] of Object.entries(TRANSLATIONS)) {
  const info = list.find((translation) => translation.key === key);
  assert(info, `${key} listed by QuranEnc`);
  await mkdir(new URL(`${meta.id}/`, OUT), { recursive: true });
  let total = 0;
  for (let surah = 1; surah <= 114; surah += 1) {
    const verses = (await fetchJson(`${API}/translation/sura/${key}/${surah}`)).result;
    verses.forEach((verse, index) => {
      assert(Number(verse.sura) === surah && Number(verse.aya) === index + 1, `${key} order at ${surah}:${index + 1}`);
      assert(verse.translation.trim().length > 0, `${key} text of ${surah}:${index + 1}`);
    });
    total += verses.length;
    const name = String(surah).padStart(3, "0");
    await writeFile(new URL(`${meta.id}/${name}.json`, OUT), `${JSON.stringify(verses.map((verse) => [verse.translation, verse.footnotes ?? ""]))}\n`);
    if (process.stdout.isTTY) process.stdout.write(`\r${key} ${surah}/114   `);
  }
  assert(total === 6236, `${key}: 6236 verses, got ${total}`);
  sources.push({ id: meta.id, name: meta.name, publisher: meta.publisher, language: "fr", version: info.version, source: `https://quranenc.com/fr/browse/${key}`, terms: "Republié sans modification, avec l’éditeur, la source (QuranEnc.com) et la version, conformément aux conditions de QuranEnc." });
  console.log(`${key} v${info.version}: ${total} verses`);
}
await writeFile(new URL("index.json", OUT), `${JSON.stringify(sources, null, 1)}\n`);
