import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { SrsCard } from "@/features/srs/model";
import { ReviewCard } from "./review-card";

const card: SrsCard = {
  id: "letter:lettre_b", contentId: "lettre_b", contentType: "letter", front: "ب", back: "bâ'", due: "2026-09-23T08:00:00.000Z",
  stability: 0, difficulty: 0, elapsedDays: 0, scheduledDays: 0, learningSteps: 0, reps: 0, lapses: 0, state: 0,
};

describe("ReviewCard", () => {
  it("offers four honest difficulty ratings after revealing the answer", async () => {
    render(<ReviewCard card={card} onRate={vi.fn()} />);
    screen.getByRole("button", { name: /voir la réponse/i }).click();
    expect(await screen.findByRole("button", { name: "Bien" })).toBeVisible();
    expect(screen.getByRole("button", { name: "À revoir" })).toBeVisible();
  });

  it("asks to recite a verse from its reference and first word, then shows it", async () => {
    const verse: SrsCard = { ...card, id: "verse:1:2", contentId: "1:2", contentType: "verse", front: "Al-Fatihah 1:2", back: "ٱلْحَمْدُ لِلَّهِ رَبِّ ٱلْعَٰلَمِينَ" };
    render(<ReviewCard card={verse} onRate={vi.fn()} />);
    expect(screen.getByText("Al-Fatihah 1:2")).toBeVisible();
    expect(screen.getByText("ٱلْحَمْدُ")).toBeVisible();
    expect(screen.queryByText(verse.back)).not.toBeInTheDocument();
    screen.getByRole("button", { name: /voir la réponse/i }).click();
    expect(await screen.findByText(verse.back)).toBeVisible();
  });
});
