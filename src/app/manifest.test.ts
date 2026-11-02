import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import manifest from "./manifest";

describe("PWA icons", () => {
  it("publishes the required PNG install icons", () => {
    const icons = manifest().icons ?? [];
    const expected = [
      ["/icons/icon-192.png", "192x192"],
      ["/icons/icon-512.png", "512x512"],
      ["/icons/apple-touch-icon.png", "180x180"],
    ];

    for (const [src, sizes] of expected) {
      expect(icons).toEqual(expect.arrayContaining([expect.objectContaining({ src, sizes, type: "image/png" })]));
      const bytes = fs.readFileSync(path.join(process.cwd(), "public", src));
      expect(bytes.length).toBeGreaterThan(1_000);
      expect(bytes.subarray(0, 8)).toEqual(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
      const [width, height] = sizes.split("x").map(Number);
      expect(bytes.readUInt32BE(16)).toBe(width);
      expect(bytes.readUInt32BE(20)).toBe(height);
    }
  });

  it("declares both any and maskable purposes for the 512x512 icon", () => {
    const icons = manifest().icons ?? [];
    for (const purpose of ["any", "maskable"]) {
      expect(icons).toEqual(
        expect.arrayContaining([expect.objectContaining({ sizes: "512x512", type: "image/png", purpose })]),
      );
    }
  });
});
