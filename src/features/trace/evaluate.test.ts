import { describe, expect, it } from "vitest";
import { acceptStroke, evaluateTrace } from "./evaluate";
import type { Stroke } from "./geometry";

function line(x1: number, y1: number, x2: number, y2: number): Stroke {
  return [{ x: x1, y: y1 }, { x: x2, y: y2 }];
}

describe("trace evaluation", () => {
  it("scores a translated and scaled stroke as similar", () => {
    const result = evaluateTrace([line(10, 10, 10, 100)], [line(0.5, 0, 0.5, 1)]);
    expect(result.score).toBeGreaterThan(0.8);
    expect(result.passed).toBe(true);
  });

  it("rejects a cancelled, very short, or secondary-pointer stroke", () => {
    const longLine = line(0, 0, 100, 100);
    expect(acceptStroke({ durationMs: 50, points: line(0, 0, 1, 1), isPrimary: true, cancelled: false })).toBe(false);
    expect(acceptStroke({ durationMs: 200, points: longLine, isPrimary: false, cancelled: false })).toBe(false);
    expect(acceptStroke({ durationMs: 200, points: longLine, isPrimary: true, cancelled: true })).toBe(false);
  });

  it("identifies a reversed direction", () => {
    const result = evaluateTrace([line(0, 1, 0, 0)], [line(0, 0, 0, 1)]);
    expect(result.reversed).toBe(true);
  });

  it("preserves dot placement across a multi-stroke glyph", () => {
    const bowl = line(0, 0.5, 1, 0.5);
    const below = [line(0.45, 0.9, 0.55, 0.9)];
    const above = [line(0.45, 0.1, 0.55, 0.1)];
    expect(evaluateTrace([bowl, ...below], [bowl, ...below]).passed).toBe(true);
    expect(evaluateTrace([bowl, ...above], [bowl, ...below]).passed).toBe(false);
  });
});
