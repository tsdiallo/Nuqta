"use client";

import { useState } from "react";
import type { Exercise } from "@/features/curriculum/schema";

type Pair = Record<string, string>;

export function MatchingExercise({ exercise, onAnswer, disabled }: { exercise: Exercise; onAnswer(answer: unknown): void; disabled: boolean }) {
  const pairs = Array.isArray(exercise.reponses) ? exercise.reponses.filter((item): item is Pair => typeof item === "object" && item !== null) : [];
  const [selected, setSelected] = useState<string[]>([]);
  return (
    <div>
      <p className="text-sm text-muted">{exercise.consigne}</p>
      <h2 className="mt-4 font-serif text-2xl font-bold">{exercise.question}</h2>
      <div className="mt-6 grid gap-3">
        {pairs.map((pair, index) => {
          const label = Object.values(pair).join(" · ");
          return <button key={`${label}-${index}`} type="button" disabled={disabled} onClick={() => setSelected((value) => value.includes(label) ? value.filter((entry) => entry !== label) : [...value, label])} className={`min-h-14 rounded-2xl border px-4 text-left ${selected.includes(label) ? "border-mastery bg-mastery/10" : "border-line bg-surface"}`}>{label}</button>;
        })}
      </div>
      <button type="button" disabled={disabled || pairs.length === 0} onClick={() => onAnswer(exercise.reponses)} className="mt-7 min-h-14 w-full rounded-2xl bg-ink px-5 font-semibold text-paper">Vérifier les associations</button>
    </div>
  );
}
