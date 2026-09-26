// Imports the Quran for Nuqta, verbatim, from reference sources. Nothing here writes Quran text:
// - Arabic text: Tanzil Project, Uthmani 1.1 (XML, pause marks excluded), with its license block;
// - French translation: Muhammad Hamidullah, from Tanzil (fr.hamidullah);
// - surah names and juz / hizb numbers: api.quran.com;
// - tajweed rules: alquran.cloud "quran-tajweed", projected onto the Tanzil text (scripts/tajweed.mjs).
// Integrity checks: 114 surahs, 6236 verses, the verse count of each surah from both sources,
// and each verse's word count against the word-by-word data of quran.com (used for word audio).
// Usage: node scripts/import-quran.mjs
import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { projectTajweed } from "./tajweed.mjs";

const TEXT_URL = "https://tanzil.net/pub/download/index.php?quranType=uthmani&outType=xml&agree=true";
const TRANSLATION_URL = "https://tanzil.net/trans/?transID=fr.hamidullah&type=txt-2";
const API = "https://api.quran.com/api/v4";
const TAJWEED_URL = "https://api.alquran.cloud/v1/quran/quran-tajweed";
// Share of tajweed rules allowed to find no letter in the Tanzil text (e.g. on pause signs).
const MAX_LOST_TAJWEED = 0.01;
// 11:13 word 3: ٱفْتَرَىٰهُ (Tanzil) / افْتَرَاهُ (quran.com), the same word in two spellings.
const MAX_SPELLING_DIFFERENCES = 1;
const OUT = new URL("../public/data/quran/", import.meta.url);

async function fetchText(url) {
  for (let attempt = 1; ; attempt += 1) {
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error(`${response.status} ${url}`);
      return await response.text();
    } catch (error) {
      if (attempt === 4) throw error;
      await new Promise((resolve) => setTimeout(resolve, 1000 * 2 ** attempt));
    }
  }
}

function assert(condition, message) {
  if (!condition) throw new Error(`Integrity check failed: ${message}`);
}

const decode = (value) => value.replace(/&quot;/g, "\"").replace(/&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");

const LETTERS = /[\u0621-\u063A\u0641-\u064A]/g; // base letters only, without marks
const letters = (text) => (text.match(LETTERS) ?? []).join("").replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي");

// quran.com joins a few words into one audio unit (e.g. « بَعْدَ مَا »): the Tanzil words are grouped
// the same way, by their letters, so word n plays audio n. The verse text itself is never changed.
function groupWords(text, apiWords, key) {
  const tokens = text.split(" ");
  const groups = [];
  let next = 0;
  apiWords.forEach((word, index) => {
    const target = letters(word.text_uthmani);
    const group = [tokens[next]];
    next += 1;
    while (letters(group.join(" ")).length < target.length && tokens.length - next > apiWords.length - index - 1) {
      group.push(tokens[next]);
      next += 1;
    }
    groups.push(group.join(" "));
  });
  assert(next === tokens.length && groups.every(Boolean), `word count of ${key}: ${tokens.length} words for ${apiWords.length} audio units`);
  assert(groups.join(" ") === text, `grouping keeps ${key} verbatim`);
  groups.forEach((group, position) => {
    if (letters(group) !== letters(apiWords[position].text_uthmani)) mismatches.push(`${key}:${position + 1} ${group} / ${apiWords[position].text_uthmani}`);
  });
  return groups;
}
const mismatches = [];

const xml = await fetchText(TEXT_URL);
const license = xml.match(/<!--([\s\S]*?)-->/)[1].trim();
// Each surah file carries the Tanzil notice, as its terms of use require; a verse's text is its words joined by spaces.
const SOURCE_NOTICE = { text: "Tanzil Project (https://tanzil.net), Uthmani 1.1, verbatim", license, translation: "Muhammad Hamidullah (fr.hamidullah, via tanzil.net)" };
const surahs = [...xml.matchAll(/<sura index="(\d+)" name="([^"]*)">([\s\S]*?)<\/sura>/g)].map(([, index, name, body]) => ({
  n: Number(index),
  ar: decode(name),
  verses: [...body.matchAll(/<aya index="(\d+)" text="([^"]*)"(?: bismillah="([^"]*)")?\s*\/>/g)].map(([, verse, text, bismillah]) => ({ n: Number(verse), text: decode(text), bismillah: bismillah && decode(bismillah) })),
}));
assert(surahs.length === 114, `114 surahs, got ${surahs.length}`);
assert(surahs.reduce((sum, surah) => sum + surah.verses.length, 0) === 6236, "6236 verses");
surahs.forEach((surah, index) => {
  assert(surah.n === index + 1, `surah order at ${index + 1}`);
  surah.verses.forEach((verse, position) => assert(verse.n === position + 1, `verse order ${surah.n}:${position + 1}`));
});

const translationFile = await fetchText(TRANSLATION_URL);
const translation = new Map();
for (const line of translationFile.split("\n")) {
  const match = line.match(/^(\d+)\|(\d+)\|(.*)$/);
  if (match) translation.set(`${match[1]}:${match[2]}`, match[3].trim());
}
const translationNotice = translationFile.split("\n").filter((line) => line.startsWith("#")).join("\n").trim();
assert(translation.size === 6236, `6236 translated verses, got ${translation.size}`);

const tajweed = JSON.parse(await fetchText(TAJWEED_URL)).data.surahs;
assert(tajweed.length === 114, "114 surahs in the tajweed edition");
let tajweedRules = 0;
let tajweedLost = 0;

const chapters = JSON.parse(await fetchText(`${API}/chapters?language=fr`)).chapters;
assert(chapters.length === 114, "114 chapters from quran.com");

const index = [];
const checksum = createHash("sha256");
const juzStarts = [];
const hizbStarts = [];
const pageStarts = [];
await mkdir(new URL("sourates/", OUT), { recursive: true });
for (const surah of surahs) {
  const chapter = chapters[surah.n - 1];
  assert(chapter.id === surah.n && chapter.verses_count === surah.verses.length, `verse count of surah ${surah.n}`);
  const meta = [];
  for (let page = 1; meta.length < surah.verses.length; page += 1) {
    const body = JSON.parse(await fetchText(`${API}/verses/by_chapter/${surah.n}?words=true&word_fields=text_uthmani&per_page=50&page=${page}`));
    assert(body.verses.length > 0, `quran.com verses of surah ${surah.n}`);
    meta.push(...body.verses);
  }
  const verses = surah.verses.map((verse, position) => {
    const info = meta[position];
    const key = `${surah.n}:${verse.n}`;
    assert(info.verse_key === key, `quran.com order at ${key}`);
    const words = groupWords(verse.text, info.words.filter((word) => word.char_type_name === "word"), key);
    if (juzStarts.length < info.juz_number) juzStarts.push({ juz: info.juz_number, surah: surah.n, verse: verse.n });
    checksum.update(`${key}|${verse.text}\n`);
    let marked = tajweed[surah.n - 1].ayahs[position].text;
    // The edition opens surahs with the basmala, which Nuqta shows apart.
    if (position === 0 && surah.verses[0].bismillah) marked = marked.split(" ").slice(4).join(" ");
    const projection = projectTajweed(marked, verse.text);
    tajweedRules += projection.rules.length + projection.lost;
    tajweedLost += projection.lost;
    if (hizbStarts.length < info.hizb_number) hizbStarts.push({ hizb: info.hizb_number, surah: surah.n, verse: verse.n });
    if (pageStarts.length < info.page_number) pageStarts.push({ page: info.page_number, surah: surah.n, verse: verse.n });
    return { n: verse.n, juz: info.juz_number, hizb: info.hizb_number, rub: info.rub_el_hizb_number, page: info.page_number, words, fr: translation.get(key), tj: projection.rules };
  });
  const bismillah = surah.verses[0].bismillah ?? null;
  await writeFile(new URL(`sourates/${String(surah.n).padStart(3, "0")}.json`, OUT), `${JSON.stringify({ source: SOURCE_NOTICE, n: surah.n, ar: surah.ar, bismillah, verses })}\n`);
  index.push({ n: surah.n, ar: surah.ar, name: chapter.name_simple, fr: chapter.translated_name.name, verses: verses.length, place: chapter.revelation_place, juz: verses[0].juz });
  if (process.stdout.isTTY) process.stdout.write(`\r${surah.n}/114`);
}
assert(juzStarts.length === 30, "30 juz");
assert(hizbStarts.length === 60 && hizbStarts.every((start, index) => start.hizb === index + 1), "60 hizb in order");
assert(pageStarts.length === 604 && pageStarts.every((start, index) => start.page === index + 1), "604 pages in order");
console.log(`\nTajweed rules projected: ${tajweedRules - tajweedLost} / ${tajweedRules} (${tajweedLost} without a letter)`);
assert(tajweedLost / tajweedRules <= MAX_LOST_TAJWEED, "tajweed projection");
console.log(`\nWords whose letters differ between Tanzil and quran.com: ${mismatches.length}`);
for (const line of mismatches.slice(0, 40)) console.log(line);
assert(mismatches.length <= MAX_SPELLING_DIFFERENCES, "word alignment");

await writeFile(new URL("index.json", OUT), `${JSON.stringify({
  sources: {
    text: { name: "Tanzil Project, Uthmani 1.1", url: "https://tanzil.net", license },
    translation: { name: "Muhammad Hamidullah (fr.hamidullah)", url: "https://tanzil.net/trans/", notice: translationNotice },
    metadata: { name: "Quran.com API", url: "https://api.quran.com" },
    tajweed: { name: "alquran.cloud, quran-tajweed", url: "https://alquran.cloud" },
    audio: { verses: "Mishary Rashid Alafasy, everyayah.com", words: "Quran.com (audio.qurancdn.com)" },
  },
  // SHA-256 of every "surah:verse|text" line: the tests recompute it from the surah files.
  checksum: checksum.digest("hex"),
  surahs: index,
  juz: juzStarts,
  hizb: hizbStarts,
  pages: pageStarts,
}, null, 1)}\n`);
console.log("\nQuran imported: 114 surahs, 6236 verses, 30 juz.");
