import { describe, expect, it } from "vitest";
import { offlineFallbackPath } from "./navigation-fallback";

describe("offline navigation fallback policy", () => {
  it("uses the offline page only for an uncached navigation", () => {
    expect(offlineFallbackPath({ mode: "navigate", cached: false })).toBe("/offline");
    expect(offlineFallbackPath({ mode: "same-origin", cached: false })).toBeNull();
    expect(offlineFallbackPath({ mode: "navigate", cached: true })).toBeNull();
  });
});
