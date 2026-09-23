import { describe, expect, it } from "vitest";
import { createOrStrengthenCard, getDueCards, reviewCard } from "./scheduler";

describe("SRS scheduler", () => {
  it("creates an error card due now and schedules a good review later", () => {
    const now = new Date("2026-09-23T08:00:00Z");
    const card = createOrStrengthenCard(undefined, { contentId: "lettre_b", contentType: "letter", front: "ب", back: "bâ'" }, now);
    expect(getDueCards([card], now)).toHaveLength(1);
    const reviewed = reviewCard(card, "good", now);
    expect(new Date(reviewed.due).getTime()).toBeGreaterThan(now.getTime());
  });

  it("strengthens an existing error card without duplicating its identity", () => {
    const now = new Date("2026-09-23T08:00:00Z");
    const original = createOrStrengthenCard(undefined, { contentId: "e1", contentType: "exercise", front: "Question", back: "Réponse" }, now);
    expect(createOrStrengthenCard(original, { contentId: "e1", contentType: "exercise", front: "Question", back: "Réponse" }, now).id).toBe(original.id);
  });
});
