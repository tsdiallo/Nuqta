import { resampleStroke, reverseStroke, type Stroke } from "./geometry";

export type CapturedStroke = {
  durationMs: number;
  points: Stroke;
  isPrimary: boolean;
  cancelled: boolean;
};

export type TraceEvaluation = {
  score: number;
  passed: boolean;
  reversed: boolean;
  missingStrokes: number;
};

export function acceptStroke(capture: CapturedStroke): boolean {
  if (!capture.isPrimary || capture.cancelled || capture.durationMs < 80 || capture.points.length < 2) return false;
  const start = capture.points[0];
  const end = capture.points.at(-1)!;
  return Math.hypot(end.x - start.x, end.y - start.y) >= 4;
}

function compare(input: Stroke[], reference: Stroke[]) {
  const count = Math.min(input.length, reference.length);
  if (count === 0) return 1;
  const normalizedInput = normalizeTrace(input);
  const normalizedReference = normalizeTrace(reference);
  let sum = 0;
  for (let index = 0; index < count; index += 1) {
    const left = resampleStroke(normalizedInput[index]);
    const right = resampleStroke(normalizedReference[index]);
    sum += left.reduce((distance, point, pointIndex) => distance + Math.hypot(point.x - right[pointIndex].x, point.y - right[pointIndex].y), 0) / left.length;
  }
  return sum / count + Math.abs(input.length - reference.length) * 0.2;
}

function normalizeTrace(strokes: Stroke[]): Stroke[] {
  const points = strokes.flat();
  if (!points.length) return strokes;
  const minX = Math.min(...points.map((point) => point.x));
  const maxX = Math.max(...points.map((point) => point.x));
  const minY = Math.min(...points.map((point) => point.y));
  const maxY = Math.max(...points.map((point) => point.y));
  const scale = Math.max(maxX - minX, maxY - minY, 1e-6);
  return strokes.map((stroke) => stroke.map((point) => ({ x: (point.x - minX) / scale, y: (point.y - minY) / scale })));
}

export function evaluateTrace(input: Stroke[], reference: Stroke[], threshold = 0.62): TraceEvaluation {
  const forwardDistance = compare(input, reference);
  const reversedDistance = compare(input.map(reverseStroke), reference);
  const score = Math.max(0, Math.min(1, 1 - forwardDistance));
  return {
    score,
    passed: score >= threshold && input.length >= reference.length,
    reversed: reversedDistance + 0.08 < forwardDistance,
    missingStrokes: Math.max(0, reference.length - input.length),
  };
}
