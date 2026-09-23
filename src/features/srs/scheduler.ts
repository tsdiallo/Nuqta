import { createEmptyCard, fsrs, Rating, type Card, type CardInput } from "ts-fsrs";
import type { ReviewRating, SrsCard } from "./model";

const scheduler = fsrs({ request_retention: 0.9, enable_fuzz: false });

type CardContent = Pick<SrsCard, "contentId" | "contentType" | "front" | "back">;

function fromFsrs(card: Card, content: CardContent, id: string): SrsCard {
  return {
    id,
    ...content,
    due: card.due.toISOString(),
    stability: card.stability,
    difficulty: card.difficulty,
    elapsedDays: card.elapsed_days,
    scheduledDays: card.scheduled_days,
    learningSteps: card.learning_steps,
    reps: card.reps,
    lapses: card.lapses,
    state: card.state,
    lastReview: card.last_review?.toISOString(),
  };
}

function toFsrs(card: SrsCard): CardInput {
  return {
    due: card.due,
    stability: card.stability,
    difficulty: card.difficulty,
    elapsed_days: card.elapsedDays,
    scheduled_days: card.scheduledDays,
    learning_steps: card.learningSteps,
    reps: card.reps,
    lapses: card.lapses,
    state: card.state,
    last_review: card.lastReview,
  };
}

export function createOrStrengthenCard(existing: SrsCard | undefined, content: CardContent, now: Date): SrsCard {
  if (existing) return { ...existing, ...content, due: now.toISOString(), lapses: existing.lapses + 1 };
  const id = `${content.contentType}:${content.contentId}`;
  return fromFsrs(createEmptyCard(now), content, id);
}

export function reviewCard(card: SrsCard, rating: ReviewRating, now: Date): SrsCard {
  const ratings = { again: Rating.Again, hard: Rating.Hard, good: Rating.Good, easy: Rating.Easy } as const;
  const result = scheduler.next(toFsrs(card), now, ratings[rating]);
  return fromFsrs(result.card, card, card.id);
}

export function getDueCards(cards: SrsCard[], now = new Date()): SrsCard[] {
  return cards.filter((card) => new Date(card.due).getTime() <= now.getTime()).sort((a, b) => a.due.localeCompare(b.due));
}
