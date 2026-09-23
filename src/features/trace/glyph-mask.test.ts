import { describe, expect, it } from "vitest";
import { evaluateGlyphTrace, glyphMaskFromDevicePixels, type GlyphMask } from "./glyph-mask";

describe("glyph-mask trace evaluation", () => {
  const mask: GlyphMask = {
    width: 100,
    height: 100,
    points: Array.from({ length: 61 }, (_, index) => ({ x: 20 + index, y: 50 })),
  };

  it("accepts a useful stroke that follows and covers the glyph", () => {
    const result = evaluateGlyphTrace([[{ x: 20, y: 50 }, { x: 50, y: 50 }, { x: 80, y: 50 }]], mask);
    expect(result.passed).toBe(true);
    expect(result.score).toBeGreaterThan(0.7);
  });

  it("rejects a distant stroke", () => {
    const result = evaluateGlyphTrace([[{ x: 5, y: 5 }, { x: 5, y: 90 }]], mask);
    expect(result.passed).toBe(false);
  });

  it.each([2, 3])("normalizes a DPR %i backing store into CSS coordinates", (dpr) => {
    const width = 100 * dpr;
    const height = 100 * dpr;
    const data = new Uint8ClampedArray(width * height * 4);
    data[((50 * dpr) * width + (20 * dpr)) * 4 + 3] = 255;
    const result = glyphMaskFromDevicePixels({ width, height, data } as ImageData, dpr, 1);

    expect(result.width).toBe(100);
    expect(result.height).toBe(100);
    expect(result.points).toContainEqual({ x: 20, y: 50 });
  });
});
