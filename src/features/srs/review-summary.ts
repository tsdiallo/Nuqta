import type { SrsCard } from "./model";

export type ReviewSummary = { due: number; nextDue: Date | null };

export function summarizeReviews(cards: readonly SrsCard[], now: Date): ReviewSummary {
  let due = 0;
  let nextDue: Date | null = null;
  for (const card of cards) {
    const at = new Date(card.due);
    if (at.getTime() <= now.getTime()) due += 1;
    else if (nextDue === null || at < nextDue) nextDue = at;
  }
  return { due, nextDue };
}

// Human wording for the wait until the next review, in calendar days once it is not today.
export function formatUntil(next: Date, now: Date): string {
  const minutes = Math.max(1, Math.round((next.getTime() - now.getTime()) / 60_000));
  const startOf = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  const days = Math.round((startOf(next) - startOf(now)) / 86_400_000);
  if (days === 1) return "demain";
  if (days > 1) return `dans ${days} jours`;
  if (minutes < 60) return "dans moins d’une heure";
  const hours = Math.round(minutes / 60);
  return `dans ${hours} h`;
}
