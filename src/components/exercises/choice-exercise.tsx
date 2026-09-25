"use client";

import { useState } from "react";
import type { Exercise } from "@/features/curriculum/schema";
import { ArabicText } from "@/components/arabic/arabic-text";
import { MixedText } from "@/components/arabic/mixed-text";
import { AudioButton } from "@/components/arabic/audio-button";

export function ChoiceExercise({ exercise, onAnswer, disabled, choices = exercise.propositions ?? [] }: { exercise: Exercise; onAnswer(answer: string | { skipped: true }): void; disabled: boolean; choices?: string[] }) {
  const [audioUnavailable, setAudioUnavailable] = useState(false);
  return (
    <div>
      <MixedText as="p" className="text-sm leading-6 text-muted">{exercise.consigne}</MixedText>
      {(exercise.audio || typeof exercise.texte_audio === "string") && <div className="mt-7"><AudioButton text={typeof exercise.texte_audio === "string" ? exercise.texte_audio : exercise.arabe ?? String(exercise.reponse ?? "")} slug={exercise.audio} onUnavailable={() => setAudioUnavailable(true)} />{audioUnavailable && <button type="button" disabled={disabled} onClick={() => onAnswer({ skipped: true })} className="mt-3 min-h-12 font-semibold text-ink underline">Continuer sans notation</button>}</div>}
      {exercise.arabe && <ArabicText as="div" className="my-6 text-center text-6xl text-ink">{exercise.arabe}</ArabicText>}
      <MixedText as="h2" className="mt-5 font-serif text-2xl font-bold leading-tight">{exercise.question}</MixedText>
      {choices.length ? (
        <div className="mt-7 grid gap-3">
          {choices.map((choice) => <button key={choice} type="button" disabled={disabled} onClick={() => onAnswer(choice)} className="min-h-14 rounded-2xl border border-line bg-surface px-4 text-left font-semibold text-ink shadow-sm transition active:scale-[0.99] disabled:opacity-60"><MixedText className="text-xl">{choice}</MixedText></button>)}
        </div>
      ) : <UnavailableExercise onSkip={() => onAnswer({ skipped: true })} />}
    </div>
  );
}

function UnavailableExercise({ onSkip }: { onSkip(): void }) {
  return <div className="mt-7 rounded-2xl border border-line bg-surface p-5"><p className="text-sm text-muted">Cet exercice ne contient pas encore de choix exploitables et ne sera pas noté.</p><button type="button" onClick={onSkip} className="mt-4 min-h-12 font-semibold text-ink underline">Continuer sans notation</button></div>;
}
