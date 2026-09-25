"use client";

import { useState } from "react";
import type { ReviewRating, SrsCard } from "@/features/srs/model";
import { ArabicText } from "@/components/arabic/arabic-text";

const ratings: { value: ReviewRating; label: string; className: string }[] = [
  { value: "again", label: "À revoir", className: "border-danger" },
  { value: "hard", label: "Difficile", className: "border-saffron" },
  { value: "good", label: "Bien", className: "border-mastery" },
  { value: "easy", label: "Facile", className: "border-ink" },
];

export function ReviewCard({ card, onRate }: { card: SrsCard; onRate(rating: ReviewRating): void }) {
  const [revealed, setRevealed] = useState(false);
  return (
    <article className="mt-8">
      {card.contentType === "verse" ? (
        <>
          <p className="text-center text-sm text-muted">Récitez le verset de mémoire, puis retournez la carte.</p>
          <div className="mt-5 grid min-h-64 place-items-center rounded-[1.75rem] border border-line bg-surface p-7 text-center shadow-sm">
            <div>
              <p className="font-serif text-2xl font-bold">{card.front}</p>
              <p className="mt-3 text-sm text-muted">Il commence par <ArabicText className="text-2xl">{card.back.split(" ")[0]}</ArabicText></p>
              {revealed && <ArabicText as="p" className="mt-6 block border-t border-line pt-5 text-[1.7rem] leading-[2.2]">{card.back}</ArabicText>}
            </div>
          </div>
        </>
      ) : (
        <>
          <p className="text-center text-sm text-muted">Lisez, puis retournez la carte.</p>
          <div className="mt-5 grid min-h-64 place-items-center rounded-[1.75rem] border border-line bg-surface p-7 text-center shadow-sm">
            <div><ArabicText as="div" className="text-6xl">{card.front}</ArabicText>{revealed && <p className="mt-6 border-t border-line pt-5 text-lg font-semibold">{card.back}</p>}</div>
          </div>
        </>
      )}
      {!revealed ? <button type="button" onClick={() => setRevealed(true)} className="mt-5 min-h-14 w-full rounded-2xl bg-primary font-semibold text-on-primary">Voir la réponse</button> : <div className="mt-5 grid grid-cols-2 gap-3">{ratings.map((rating) => <button key={rating.value} type="button" onClick={() => onRate(rating.value)} className={`min-h-14 rounded-2xl border-2 bg-surface font-semibold ${rating.className}`}>{rating.label}</button>)}</div>}
    </article>
  );
}
