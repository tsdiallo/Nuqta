import { describe, expect, it } from "vitest";
import { normalizeFirstName } from "./first-name";

describe("normalizeFirstName", () => {
  it("trims and collapses whitespace", () => {
    expect(normalizeFirstName("  Aïcha   Diallo  ")).toBe("Aïcha Diallo");
  });

  it("returns null for a blank name", () => {
    expect(normalizeFirstName("   ")).toBeNull();
  });

  it("limits names to forty Unicode code points", () => {
    expect([...normalizeFirstName("ا".repeat(45))!]).toHaveLength(40);
  });

  it("keeps HTML-looking input as plain data", () => {
    expect(normalizeFirstName("<b>Ali</b>")).toBe("<b>Ali</b>");
  });
});
