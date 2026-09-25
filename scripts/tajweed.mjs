// Tajweed rules from the alquran.cloud "quran-tajweed" edition, projected onto the Tanzil text
// that Nuqta displays. That edition marks rules inline, e.g. "[h:1[ٱ]للَّهِ", on a variant of
// the same text (tatweel, ٲ for the superscript alef, pause signs): the rules are aligned
// character by character and widened to whole letters, and the displayed text never changes.

const MARKUP = /\[([a-z])(?::\d+)?\[([^\]]*)\]/g;

// Plain text of a marked verse, with each rule as [start, end, code] on that plain text.
export function parseTajweed(marked) {
  let plain = "";
  const rules = [];
  let last = 0;
  for (const match of marked.matchAll(MARKUP)) {
    plain += marked.slice(last, match.index);
    rules.push([plain.length, plain.length + match[2].length, match[1]]);
    plain += match[2];
    last = match.index + match[0].length;
  }
  plain += marked.slice(last);
  return { plain, rules };
}

const same = (a, b) => a === b || (a === "ٲ" && b === "ٰ");

// For each index of `from`, the matching index in `to` (or -1), by longest common subsequence.
function align(from, to) {
  const n = from.length;
  const m = to.length;
  const lengths = new Int32Array((n + 1) * (m + 1));
  for (let i = n - 1; i >= 0; i -= 1) for (let j = m - 1; j >= 0; j -= 1) {
    lengths[i * (m + 1) + j] = same(from[i], to[j]) ? lengths[(i + 1) * (m + 1) + j + 1] + 1 : Math.max(lengths[(i + 1) * (m + 1) + j], lengths[i * (m + 1) + j + 1]);
  }
  const map = new Int32Array(n).fill(-1);
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (same(from[i], to[j])) { map[i] = j; i += 1; j += 1; }
    else if (lengths[(i + 1) * (m + 1) + j] >= lengths[i * (m + 1) + j + 1]) i += 1;
    else j += 1;
  }
  return map;
}

// Rules as [start, end, code] on `text`, each covering whole letters (a letter with its marks),
// within one word and never overlapping; `lost` counts rules that matched nothing in `text`.
export function projectTajweed(marked, text) {
  const { plain, rules } = parseTajweed(marked);
  const map = align(plain, text);
  const segmenter = new Intl.Segmenter("ar", { granularity: "grapheme" });
  const clusterStart = new Int32Array(text.length + 1);
  const clusterEnd = new Int32Array(text.length + 1);
  for (const { index, segment } of segmenter.segment(text)) {
    for (let k = index; k < index + segment.length; k += 1) { clusterStart[k] = index; clusterEnd[k] = index + segment.length; }
  }
  const projected = [];
  let lost = 0;
  for (const [start, end, code] of rules) {
    const hits = [];
    for (let k = start; k < end; k += 1) if (map[k] >= 0) hits.push(map[k]);
    if (hits.length === 0) { lost += 1; continue; }
    let from = clusterStart[Math.min(...hits)];
    const to = clusterEnd[Math.max(...hits)];
    const previous = projected.at(-1);
    if (previous && from < previous[1]) from = previous[1];
    // A rule between two words (idgham, ikhfa…) colors its letters on each side of the space.
    let pieceStart = from;
    for (let k = from; k <= to; k += 1) {
      if (k === to || text[k] === " ") {
        if (k > pieceStart) projected.push([pieceStart, k, code]);
        pieceStart = k + 1;
      }
    }
  }
  return { rules: projected, lost };
}
