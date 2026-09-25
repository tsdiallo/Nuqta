// Splits a vocalized Arabic word into tiles of one base letter with its marks (harakat,
// shadda, soukoun), which is what the learner assembles back, right to left.
export function wordTiles(word: string): string[] {
  const segmenter = new Intl.Segmenter("ar", { granularity: "grapheme" });
  return Array.from(segmenter.segment(word.trim().normalize("NFC")), (part) => part.segment).filter((tile) => tile.trim() !== "");
}

// Distractor tiles taken from the other letters of the lesson, never equal to a real tile.
export function distractorTiles(tiles: readonly string[], candidates: readonly string[], count = 1): string[] {
  const used = new Set(tiles.map((tile) => tile.normalize("NFC")));
  const result: string[] = [];
  for (const candidate of candidates) {
    const tile = candidate.trim().normalize("NFC");
    if (!tile || used.has(tile)) continue;
    used.add(tile);
    result.push(tile);
    if (result.length === count) break;
  }
  return result;
}
