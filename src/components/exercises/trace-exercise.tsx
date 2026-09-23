"use client";

import { useState } from "react";
import type { Exercise } from "@/features/curriculum/schema";
import type { TraceEvaluation } from "@/features/trace/evaluate";
import { getEditorialReference } from "@/features/trace/reference";
import { ArabicText } from "@/components/arabic/arabic-text";
import { TraceCanvas } from "@/components/trace/trace-canvas";

export function TraceExercise({ exercise, onAnswer, disabled }: { exercise: Exercise; onAnswer(answer: TraceEvaluation): void; disabled: boolean }) {
  const editorial = getEditorialReference(exercise.arabe);
  const [evaluation, setEvaluation] = useState<TraceEvaluation | null>(null);
  if (!editorial) return <div className="rounded-2xl border border-line bg-surface p-5"><p className="font-semibold">Tracé guidé en préparation</p><p className="mt-2 text-sm leading-6 text-muted">Cette lettre reste consultable, mais son geste n’est pas encore évalué sans référence éditoriale validée.</p><button type="button" disabled={disabled} onClick={() => onAnswer({ skipped: true } as unknown as TraceEvaluation)} className="mt-5 min-h-14 w-full rounded-2xl bg-ink font-semibold text-paper">Continuer sans notation</button></div>;
  const reference = editorial.strokes;
  return (
    <div>
      <p className="text-sm text-muted">{exercise.consigne}</p>
      <h2 className="mt-3 font-serif text-2xl font-bold">{exercise.question}</h2>
      {exercise.arabe && <ArabicText as="div" className="my-3 text-center text-5xl">{exercise.arabe}</ArabicText>}
      <TraceCanvas reference={reference} onChange={(next) => setEvaluation(next)} />
      {evaluation && !evaluation.passed && <p className="mt-4 rounded-xl bg-[#FFF3D8] p-3 text-sm">{evaluation.reversed ? "Commencez de l’autre côté et suivez la flèche." : evaluation.missingStrokes ? "Il manque encore un trait ou un point." : "Restez un peu plus près du guide."}</p>}
      <button type="button" disabled={disabled || !evaluation} onClick={() => evaluation && onAnswer(evaluation)} className="mt-5 min-h-14 w-full rounded-2xl bg-saffron font-semibold text-ink disabled:opacity-50">Vérifier mon tracé</button>
    </div>
  );
}
