"use client";

import { useState } from "react";
import type { Exercise } from "@/features/curriculum/schema";
import { ArabicText } from "@/components/arabic/arabic-text";
import { MixedText } from "@/components/arabic/mixed-text";

export function CompositionExercise({ exercise, onAnswer, disabled }: { exercise: Exercise; onAnswer(answer: string): void; disabled: boolean }) {
  const tokens = exercise.propositions ?? (typeof exercise.reponse === "string" ? exercise.reponse.split(" ") : []);
  const [answer, setAnswer] = useState<string[]>([]);
  return (
    <div>
      <MixedText as="p" className="text-sm text-muted">{exercise.consigne}</MixedText>
      <MixedText as="h2" className="mt-4 font-serif text-2xl font-bold">{exercise.question}</MixedText>
      <ArabicText as="div" className="mt-7 min-h-20 rounded-2xl border border-dashed border-line bg-surface p-4 text-center text-3xl">{answer.join(" ") || "…"}</ArabicText>
      <div className="mt-5 flex flex-wrap gap-3">{tokens.map((token, index) => <button key={`${token}-${index}`} type="button" disabled={disabled} onClick={() => setAnswer((value) => [...value, token])} className="min-h-12 rounded-xl border border-line bg-surface px-4"><MixedText>{token}</MixedText></button>)}</div>
      <button type="button" disabled={disabled || answer.length === 0} onClick={() => onAnswer(answer.join(" "))} className="mt-7 min-h-14 w-full rounded-2xl bg-primary font-semibold text-on-primary">Vérifier</button>
    </div>
  );
}
