"use client";

import { useMemo, useState } from "react";
import { ReviewCard } from "@/components/exercises/review-card";
import { getDueCards } from "./scheduler";
import { useLearningStore } from "@/stores/use-learning-store";

export function ReviewQueue() {
  const cardsRecord = useLearningStore((state) => state.learning.srsCards);
  const review = useLearningStore((state) => state.reviewSrsCard);
  const [completed, setCompleted] = useState<string[]>([]);
  const due = useMemo(() => getDueCards(Object.values(cardsRecord)).filter((card) => !completed.includes(card.id)), [cardsRecord, completed]);
  const card = due[0];
  if (!card) return <div className="mt-12 rounded-[1.5rem] border border-line bg-surface p-7 text-center"><div className="mx-auto grid size-14 place-items-center rounded-full bg-mastery/15 text-2xl">✓</div><h2 className="mt-4 font-serif text-xl font-bold">Rien à réviser</h2><p className="mt-2 text-sm leading-6 text-muted">Vous êtes à jour. Revenez quand vous le souhaitez.</p></div>;
  return <><p className="mt-3 text-sm text-muted">{due.length} carte{due.length > 1 ? "s" : ""} à revoir, sans urgence.</p><ReviewCard card={card} onRate={async (rating) => { await review(card.id, rating); setCompleted((items) => [...items, card.id]); }} /></>;
}
