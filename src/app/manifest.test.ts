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
      expect(fs.statSync(path.join(process.cwd(), "public", src)).size).toBeGreaterThan(1_000);
    }
  });
});
