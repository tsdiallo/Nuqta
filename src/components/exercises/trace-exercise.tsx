"use client";

import { useState } from "react";
import type { Exercise } from "@/features/curriculum/schema";
import type { TraceEvaluation } from "@/features/trace/evaluate";
import { getEditorialReference } from "@/features/trace/reference";
import { ArabicText } from "@/components/arabic/arabic-text";
import { MixedText } from "@/components/arabic/mixed-text";
import { TraceCanvas } from "@/components/trace/trace-canvas";
import { AudioButton } from "@/components/arabic/audio-button";

// With `dictation`, the letter is only heard: it is neither shown nor drawn as a guide.
export function TraceExercise({ exercise, onAnswer, disabled, dictation = false }: { exercise: Exercise; onAnswer(answer: TraceEvaluation | { skipped: true }): void; disabled: boolean; dictation?: boolean }) {
  const editorial = getEditorialReference(exercise.arabe);
  const [evaluation, setEvaluation] = useState<TraceEvaluation | null>(null);
  return (
    <div>
      <MixedText as="p" className="text-sm text-muted">{exercise.consigne}</MixedText>
      <MixedText as="h2" className="mt-3 font-serif text-2xl font-bold">{exercise.question}</MixedText>
      {dictation
        ? <div className="my-4"><AudioButton text={typeof exercise.texte_audio === "string" ? exercise.texte_audio : exercise.arabe ?? ""} slug={exercise.audio} /></div>
        : exercise.arabe && <ArabicText as="div" className="my-3 text-center text-5xl">{exercise.arabe}</ArabicText>}
      <TraceCanvas reference={editorial?.strokes} targetGlyph={editorial ? undefined : exercise.arabe} hideGuide={dictation} onChange={(next) => setEvaluation(next)} />
      {evaluation && !evaluation.passed && <p className="mt-4 rounded-xl bg-warning-soft p-3 text-sm">{evaluation.reversed ? "Commencez de l’autre côté et suivez la flèche." : evaluation.missingStrokes ? "Il manque encore un trait ou un point." : dictation ? "Réécoutez la lettre, puis retracez-la." : "Restez un peu plus près du guide."}</p>}
      <button type="button" disabled={disabled || !evaluation} onClick={() => evaluation && onAnswer(evaluation)} className="mt-5 min-h-14 w-full rounded-2xl bg-saffron font-semibold text-ink disabled:opacity-50">Vérifier mon tracé</button>
      <button type="button" disabled={disabled} onClick={() => onAnswer({ skipped: true })} className="mt-3 min-h-12 w-full rounded-2xl font-semibold text-muted underline disabled:opacity-50">Je ne peux pas tracer · continuer sans notation</button>
    </div>
  );
}
