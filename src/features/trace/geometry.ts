export type Point = { x: number; y: number };
export type Stroke = Point[];

function distance(a: Point, b: Point) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function resampleStroke(stroke: Stroke, count = 48): Stroke {
  if (stroke.length < 2) return stroke;
  const lengths = stroke.slice(1).map((point, index) => distance(stroke[index], point));
  const total = lengths.reduce((sum, value) => sum + value, 0);
  if (total === 0) return Array.from({ length: count }, () => ({ ...stroke[0] }));
  const result: Stroke = [{ ...stroke[0] }];
  let segment = 0;
  let accumulated = 0;
  for (let i = 1; i < count - 1; i += 1) {
    const target = (total * i) / (count - 1);
    while (segment < lengths.length - 1 && accumulated + lengths[segment] < target) {
      accumulated += lengths[segment];
      segment += 1;
    }
    const local = (target - accumulated) / lengths[segment];
    const start = stroke[segment];
    const end = stroke[segment + 1];
    result.push({ x: start.x + (end.x - start.x) * local, y: start.y + (end.y - start.y) * local });
  }
  result.push({ ...stroke.at(-1)! });
  return result;
}

export function normalizeStroke(stroke: Stroke, count = 48): Stroke {
  const sampled = resampleStroke(stroke, count);
  const xs = sampled.map((point) => point.x);
  const ys = sampled.map((point) => point.y);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const width = maxX - minX;
  const height = maxY - minY;
  const scale = Math.max(width, height, 1e-6);
  const xOffset = (1 - width / scale) / 2;
  const yOffset = (1 - height / scale) / 2;
  return sampled.map((point) => ({ x: (point.x - minX) / scale + xOffset, y: (point.y - minY) / scale + yOffset }));
}

export function reverseStroke(stroke: Stroke): Stroke {
  return [...stroke].reverse();
}

export function strokeDistance(a: Stroke, b: Stroke): number {
  const left = normalizeStroke(a);
  const right = normalizeStroke(b);
  return left.reduce((sum, point, index) => sum + distance(point, right[index]), 0) / left.length;
}
