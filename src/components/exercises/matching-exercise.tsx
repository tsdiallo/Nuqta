"use client";

import { useState } from "react";
import type { Exercise } from "@/features/curriculum/schema";
import { MixedText } from "@/components/arabic/mixed-text";
import { shuffle } from "@/features/session/random";
import type { RandomSource } from "@/features/session/types";

type Pair = Record<string, string>;

export function MatchingExercise({ exercise, onAnswer, disabled, random = Math.random }: { exercise: Exercise; onAnswer(answer: unknown): void; disabled: boolean; random?: RandomSource }) {
  const pairs = Array.isArray(exercise.reponses) ? exercise.reponses.filter((item): item is Pair => typeof item === "object" && item !== null && Object.keys(item).length >= 2) : [];
  const [selected, setSelected] = useState<Record<number, string>>({});
  // Options are shuffled once per mount so their order never mirrors the rows.
  const [options] = useState(() => shuffle([...new Set(pairs.map((pair) => Object.values(pair)[1]))], random));
  const submittedPairs = () => pairs.map((pair, index) => {
    const [leftKey, rightKey] = Object.keys(pair);
    return { [leftKey]: pair[leftKey], [rightKey]: selected[index] };
  });
  return (
    <div>
      <MixedText as="p" className="text-sm text-muted">{exercise.consigne}</MixedText>
      <MixedText as="h2" className="mt-4 font-serif text-2xl font-bold">{exercise.question}</MixedText>
      <div className="mt-6 grid gap-3">
        {pairs.map((pair, index) => { const left = Object.values(pair)[0]; return <label key={`${left}-${index}`} className="grid min-h-16 grid-cols-[1fr_1.4fr] items-center gap-3 rounded-2xl border border-line bg-surface px-4"><MixedText className="text-xl font-semibold">{left}</MixedText><select aria-label={`Association pour ${left}`} disabled={disabled} value={selected[index] ?? ""} onChange={(event) => setSelected((current) => ({ ...current, [index]: event.target.value }))} className="min-h-11 rounded-xl border border-line bg-paper px-3"><option value="">Choisir…</option>{options.map((option) => <option key={option} value={option}>{option}</option>)}</select></label>; })}
      </div>
      <button type="button" disabled={disabled || pairs.length === 0 || Object.keys(selected).length !== pairs.length} onClick={() => onAnswer(submittedPairs())} className="mt-7 min-h-14 w-full rounded-2xl bg-primary px-5 font-semibold text-on-primary disabled:opacity-50">Vérifier les associations</button>
    </div>
  );
}
