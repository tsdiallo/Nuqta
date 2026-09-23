import type { Point, Stroke } from "./geometry";
import type { TraceEvaluation } from "./evaluate";

export type GlyphMask = {
  width: number;
  height: number;
  points: Point[];
};

function pointToSegmentDistance(point: Point, start: Point, end: Point): number {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const lengthSquared = dx * dx + dy * dy;
  if (!lengthSquared) return Math.hypot(point.x - start.x, point.y - start.y);
  const amount = Math.max(0, Math.min(1, ((point.x - start.x) * dx + (point.y - start.y) * dy) / lengthSquared));
  return Math.hypot(point.x - (start.x + amount * dx), point.y - (start.y + amount * dy));
}

function distanceToStrokes(point: Point, strokes: Stroke[]): number {
  let nearest = Number.POSITIVE_INFINITY;
  for (const stroke of strokes) {
    for (let index = 1; index < stroke.length; index += 1) {
      nearest = Math.min(nearest, pointToSegmentDistance(point, stroke[index - 1], stroke[index]));
    }
  }
  return nearest;
}

function strokeLength(strokes: Stroke[]): number {
  return strokes.reduce((total, stroke) => total + stroke.slice(1).reduce((length, point, index) => length + Math.hypot(point.x - stroke[index].x, point.y - stroke[index].y), 0), 0);
}

export function glyphMaskFromImageData(image: ImageData, step = 4): GlyphMask {
  const points: Point[] = [];
  for (let y = 0; y < image.height; y += step) {
    for (let x = 0; x < image.width; x += step) {
      if (image.data[(y * image.width + x) * 4 + 3] > 20) points.push({ x, y });
    }
  }
  return { width: image.width, height: image.height, points };
}

export function glyphMaskFromDevicePixels(image: ImageData, devicePixelRatio: number, cssStep = 4): GlyphMask {
  const dpr = Math.max(1, devicePixelRatio);
  const mask = glyphMaskFromImageData(image, Math.max(1, Math.round(cssStep * dpr)));
  return {
    width: image.width / dpr,
    height: image.height / dpr,
    points: mask.points.map((point) => ({ x: point.x / dpr, y: point.y / dpr })),
  };
}

export function evaluateGlyphTrace(strokes: Stroke[], mask: GlyphMask, tolerance = 14): TraceEvaluation {
  const inputPoints = strokes.flat();
  if (!inputPoints.length || !mask.points.length) return { score: 0, passed: false, reversed: false, missingStrokes: 0 };
  const proximity = inputPoints.filter((point) => mask.points.some((target) => Math.hypot(point.x - target.x, point.y - target.y) <= tolerance)).length / inputPoints.length;
  const coverage = mask.points.filter((point) => distanceToStrokes(point, strokes) <= tolerance).length / mask.points.length;
  const usefulLength = strokeLength(strokes) >= Math.max(12, Math.min(mask.width, mask.height) * 0.12);
  const score = Math.max(0, Math.min(1, proximity * 0.55 + coverage * 0.45));
  return { score, passed: usefulLength && proximity >= 0.6 && coverage >= 0.45, reversed: false, missingStrokes: 0 };
}
