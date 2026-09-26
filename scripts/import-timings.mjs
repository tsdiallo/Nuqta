// Word timings of the recitations, for highlighting the word being recited. From the Quran.com
// API (verse audio "segments"), for the recordings Nuqta plays from everyayah.com: the same files
// for Alafasy, Abdul Basit and Al-Minshawi, the same recording at another bitrate for Al-Husary.
// Output: public/data/quran/timings/<reciter>/<surah>.json, one entry per verse: the list of
// [word, start, end] in time order (word as grouped for the word audio, from 1; times in ms).
// A reciter may go back and repeat words, so a word can appear more than once.
// Checks: every verse of every surah in order; words without timing are reported.
// Usage: node scripts/import-timings.mjs
import { mkdir, readFile, writeFile } from "node:fs/promises";

const API = "https://api.quran.com/api/v4";
const RECITERS = { alafasy: 7, husary: 6, abdulbasit: 2, minshawi: 9 };
const OUT = new URL("../public/data/quran/timings/", import.meta.url);
const SURAHS = new URL("../public/data/quran/sourates/", import.meta.url);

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

const issues = [];
for (const [reciter, id] of Object.entries(RECITERS)) {
  await mkdir(new URL(`${reciter}/`, OUT), { recursive: true });
  for (let surah = 1; surah <= 114; surah += 1) {
    const name = String(surah).padStart(3, "0");
    const { verses } = JSON.parse(await readFile(new URL(`${name}.json`, SURAHS), "utf8"));
    const files = [];
    for (let page = 1; files.length < verses.length; page += 1) {
      const body = await fetchJson(`${API}/recitations/${id}/by_chapter/${surah}?fields=segments&per_page=50&page=${page}`);
      assert(body.audio_files.length > 0, `${reciter} ${surah} page ${page}`);
      files.push(...body.audio_files);
    }
    const timings = verses.map((verse, index) => {
      const file = files[index];
      assert(file.verse_key === `${surah}:${verse.n}`, `${reciter} order at ${surah}:${verse.n}`);
      const segments = [];
      for (const segment of file.segments ?? []) {
        // [index, word position (1-based), start ms, end ms]; some entries only carry the position.
        const [, position, start, end] = segment;
        if (typeof start !== "number" || typeof end !== "number" || end <= start || position < 1 || position > verse.words.length) continue;
        segments.push([position, Math.round(start), Math.round(end)]);
      }
      segments.sort((a, b) => a[1] - b[1]);
      const covered = new Set(segments.map(([position]) => position));
      const missing = verse.words.length - covered.size;
      if (missing) issues.push(`${reciter} ${surah}:${verse.n} ${missing}/${verse.words.length} sans minutage`);
      return segments;
    });
    await writeFile(new URL(`${reciter}/${name}.json`, OUT), `${JSON.stringify(timings)}\n`);
    if (process.stdout.isTTY) process.stdout.write(`\r${reciter} ${surah}/114   `);
  }
  console.log(`${reciter}: done`);
}
console.log(`Verses with words without timing: ${issues.length}`);
for (const line of issues.slice(0, 20)) console.log(line);
