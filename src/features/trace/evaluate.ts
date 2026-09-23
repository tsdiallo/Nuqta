import { reverseStroke, strokeDistance, type Stroke } from "./geometry";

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
  let sum = 0;
  for (let index = 0; index < count; index += 1) sum += strokeDistance(input[index], reference[index]);
  return sum / count + Math.abs(input.length - reference.length) * 0.2;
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
