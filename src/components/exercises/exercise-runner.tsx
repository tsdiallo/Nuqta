"use client";

import { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { Check, X } from "lucide-react";
import type { Exercise } from "@/features/curriculum/schema";
import { scoreExercise, type ExerciseResult } from "@/features/progress/scoring";
import { ChoiceExercise } from "./choice-exercise";
import { CompositionExercise } from "./composition-exercise";
import { MatchingExercise } from "./matching-exercise";
import { TraceExerciseLoading } from "./trace-exercise-loading";
import { ARABIC_LETTER_AUDIO } from "@/features/audio/catalog";
import { MAX_ATTEMPTS } from "@/features/session/progress";

type Feedback = { result: ExerciseResult; explanation?: string };

const TraceExercise = dynamic(
  () => import("./trace-exercise").then((module) => module.TraceExercise),
  { loading: TraceExerciseLoading },
);

export function buildChoiceOptions(exercise: Exercise, exercises: Exercise[], alphabet = Object.keys(ARABIC_LETTER_AUDIO)): string[] | undefined {
  if (exercise.type !== "ecoute_audio") return undefined;
  const answer = typeof exercise.reponse === "string" ? exercise.reponse : "";
  if (!answer) return [];
  const candidates = [
    ...(exercise.propositions ?? []),
    answer,
    ...exercises.filter((entry) => entry.type === "ecoute_audio" && typeof entry.reponse === "string").map((entry) => String(entry.reponse)),
  ];
  if (!exercise.propositions?.length) {
    const offset = [...exercise.id].reduce((sum, character) => sum + character.codePointAt(0)!, 0) % alphabet.length;
    for (let index = 0; index < alphabet.length; index += 1) candidates.push(alphabet[(offset + index) % alphabet.length]);
  }
  const choices = [...new Set(candidates)].filter(Boolean).slice(0, 4);
  if (exercise.propositions?.length) return choices;
  let seed = [...exercise.id].reduce((sum, character) => (sum * 31 + character.codePointAt(0)!) >>> 0, 2166136261);
  for (let index = choices.length - 1; index > 0; index -= 1) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const swap = seed % (index + 1);
    [choices[index], choices[swap]] = [choices[swap], choices[index]];
  }
  return choices;
}

export function ExerciseRunner({ exercises, onComplete, retryMistakes = true, onReviewCourse }: { exercises: Exercise[]; onComplete(results: ExerciseResult[]): void; retryMistakes?: boolean; onReviewCourse?: () => void }) {
  const [queue, setQueue] = useState(exercises);
  const [position, setPosition] = useState(0);
  const [results, setResults] = useState<ExerciseResult[]>([]);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [failures, setFailures] = useState<Record<string, number>>({});
  const exercise = queue[position];
  const progress = useMemo(() => queue.length ? (position + 1) / queue.length : 1, [position, queue.length]);

  if (!exercise) return <p className="text-muted">Cette leçon ne contient aucun exercice.</p>;

  function answer(value: unknown) {
    const result = scoreExercise(exercise, value);
    setResults((current) => [...current, result]);
    if (!result.correct && !result.skipped) {
      const failed = (failures[exercise.id] ?? 0) + 1;
      setFailures((current) => ({ ...current, [exercise.id]: failed }));
      if (retryMistakes && failed < MAX_ATTEMPTS) setQueue((current) => [...current, exercise]);
    }
    setFeedback({ result, explanation: exercise.explication });
  }

  function continueLesson() {
    const nextPosition = position + 1;
    setFeedback(null);
    if (nextPosition < queue.length) setPosition(nextPosition);
    else onComplete(results);
  }

  const audioChoices = buildChoiceOptions(exercise, exercises);
  const shared = { exercise, onAnswer: answer, disabled: feedback !== null };
  return (
    <div>
      {onReviewCourse && <button type="button" onClick={onReviewCourse} className="mb-5 min-h-11 rounded-xl glass px-4 text-sm font-semibold">Revoir le cours</button>}
      <div className="h-1.5 overflow-hidden rounded-full bg-line"><div className="h-full rounded-full bg-mastery transition-[width]" style={{ width: `${progress * 100}%` }} /></div>
      <p className="mt-3 text-right text-xs font-semibold text-muted">{position + 1}/{queue.length}</p>
      <div key={`${exercise.id}:${position}`} className="mt-5">
        {exercise.type === "appariement" ? <MatchingExercise {...shared} /> : exercise.type === "composition" ? <CompositionExercise {...shared} /> : exercise.type === "tracage" ? <TraceExercise {...shared} /> : <ChoiceExercise {...shared} choices={audioChoices} />}
      </div>
      {feedback && (
        <div role="status" className={`animate-sheet fixed inset-x-0 bottom-0 z-50 mx-auto max-w-[430px] border-t p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] ${feedback.result.correct ? "border-mastery/30 bg-success-soft" : "border-saffron/30 bg-warning-soft"}`}>
          <div className="flex gap-3"><span className={`grid size-9 shrink-0 place-items-center rounded-full text-white ${feedback.result.correct ? "animate-badge-pop bg-mastery" : "animate-shake bg-saffron"}`}>{feedback.result.correct ? <Check size={20} /> : <X size={20} />}</span><div><strong>{feedback.result.skipped ? "Exercice non noté" : feedback.result.correct ? "Bonne réponse !" : "On reprend ensemble"}</strong>{feedback.explanation && !feedback.result.skipped && <p className="mt-1 text-sm leading-5 text-ink/75">{feedback.explanation}</p>}</div></div>
          <button type="button" onClick={continueLesson} className="btn-3d btn-primary mt-4 min-h-12 w-full rounded-2xl bg-primary font-semibold text-on-primary">Continuer</button>
        </div>
      )}
    </div>
  );
}
