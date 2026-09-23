import type { Stroke } from "./geometry";

const bowl: Stroke = [{ x: 0.84, y: 0.35 }, { x: 0.78, y: 0.58 }, { x: 0.58, y: 0.7 }, { x: 0.3, y: 0.68 }, { x: 0.17, y: 0.52 }];
const dot = (x: number, y: number): Stroke => [{ x: x - 0.015, y }, { x: x + 0.015, y }];

export function getEditorialReference(letter = "ب"): { strokes: Stroke[]; editorial: true } | null {
  if (!(["ب", "ت", "ث"] as string[]).includes(letter)) return null;
  const pointsAbove = letter === "ت" ? [dot(0.48, 0.25), dot(0.58, 0.25)] : letter === "ث" ? [dot(0.45, 0.25), dot(0.55, 0.2), dot(0.65, 0.25)] : [];
  const pointsBelow = letter === "ب" ? [dot(0.54, 0.82)] : [];
  return { strokes: [bowl, ...pointsAbove, ...pointsBelow], editorial: true };
}
