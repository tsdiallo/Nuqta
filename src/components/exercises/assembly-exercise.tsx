"use client";

import { useState } from "react";
import { Delete } from "lucide-react";
import type { Exercise } from "@/features/curriculum/schema";
import { ArabicText } from "@/components/arabic/arabic-text";
import { MixedText } from "@/components/arabic/mixed-text";

// Tiles are placed by index, so identical tiles (a letter repeated in the word) stay independent.
export function AssemblyExercise({ exercise, tiles, onAnswer, disabled }: { exercise: Exercise; tiles: string[]; onAnswer(answer: string): void; disabled: boolean }) {
  const [placed, setPlaced] = useState<number[]>([]);
  const word = placed.map((index) => tiles[index]).join("");
  return (
    <div>
      <MixedText as="p" className="text-sm text-muted">{exercise.consigne}</MixedText>
      <MixedText as="h2" className="mt-4 font-serif text-2xl font-bold">{exercise.question}</MixedText>
      <div className="mt-7 flex min-h-24 items-center gap-2 rounded-2xl border border-dashed border-line bg-surface p-4">
        <div role="group" aria-label="Mot formé" aria-live="polite" className="min-w-0 flex-1 text-center"><ArabicText as="span" className="text-5xl">{word || "…"}</ArabicText></div>
        <button type="button" aria-label="Retirer la dernière lettre" disabled={disabled || placed.length === 0} onClick={() => setPlaced((current) => current.slice(0, -1))} className="grid size-11 shrink-0 place-items-center rounded-full text-muted disabled:opacity-30"><Delete size={20} /></button>
      </div>
      <div dir="rtl" className="mt-5 flex flex-wrap justify-center gap-3">
        {tiles.map((tile, index) => {
          const used = placed.includes(index);
          return <button key={`${tile}-${index}`} type="button" aria-label={`Lettre ${tile}`} aria-pressed={used} disabled={disabled || used} onClick={() => setPlaced((current) => [...current, index])} className="min-h-14 min-w-14 rounded-2xl border border-line bg-surface px-3 shadow-sm disabled:opacity-30"><ArabicText as="span" className="text-3xl">{tile}</ArabicText></button>;
        })}
      </div>
      <button type="button" disabled={disabled || placed.length === 0} onClick={() => onAnswer(word)} className="mt-7 min-h-14 w-full rounded-2xl bg-primary font-semibold text-on-primary disabled:opacity-50">Vérifier le mot</button>
    </div>
  );
}
