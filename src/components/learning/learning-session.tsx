"use client";

import dynamic from "next/dynamic";
import { Fragment, useEffect, useRef, useState } from "react";
import { Check, Minus, X } from "lucide-react";
import type { Lesson } from "@/features/curriculum/schema";
import { scoreExercise, type ExerciseResult } from "@/features/progress/scoring";
import { buildLessonSession } from "@/features/session/build-session";
import { buildSessionSummary, canRetry, createSessionProgress, FAST_ANSWER_MS, recordSessionAnswer, type SessionProgress } from "@/features/session/progress";
import { shuffle } from "@/features/session/random";
import type { LearningStep, RandomSource } from "@/features/session/types";
import { ChoiceExercise } from "@/components/exercises/choice-exercise";
import { MatchingExercise } from "@/components/exercises/matching-exercise";
import { AssemblyExercise } from "@/components/exercises/assembly-exercise";
import { TraceExerciseLoading } from "@/components/exercises/trace-exercise-loading";
import { LetterDiscovery } from "./letter-discovery";
import { DigitDiscovery } from "./digit-discovery";
import { SessionHeader } from "./session-header";
import { SessionResult } from "./session-result";

const TraceExercise = dynamic(() => import("@/components/exercises/trace-exercise").then((module) => module.TraceExercise), { loading: TraceExerciseLoading });

type Completion = ReturnType<typeof buildSessionSummary>;

function reshuffleChoices(choices: string[] | undefined, random: RandomSource): string[] | undefined {
  if (!choices || choices.length < 2) return choices;
  const shuffled = shuffle(choices, random);
  return shuffled.every((choice, index) => choice === choices[index]) ? [...shuffled.slice(1), shuffled[0]] : shuffled;
}

export function buildReviewContent(step: LearningStep) {
  if (!step.exercise) return { front: "Exercice de lettre", back: "À revoir" };
  if (step.exercise.type === "appariement") {
    const pairs = Array.isArray(step.exercise.reponses)
      ? step.exercise.reponses.flatMap((item) => {
          if (typeof item !== "object" || item === null) return [];
          const values = Object.values(item).filter((value): value is string => typeof value === "string");
          return values.length >= 2 ? [[values[0], values[1]] as const] : [];
        })
      : [];
    const prompt = step.exercise.question || step.exercise.consigne || "Associe les éléments";
    return {
      front: pairs.length > 0 ? `${prompt} · Éléments : ${pairs.map(([left]) => left).join(" · ")}` : prompt,
      back: pairs.length > 0 ? pairs.map(([left, right]) => `${left} ↔ ${right}`).join(" · ") : "À revoir",
    };
  }
  const front = step.skill === "listen" && step.letter
    ? `Quelle lettre correspond au son « ${step.letter.translitteration} » (${step.letter.nom}) ?`
    : step.skill === "listen" && step.digit
    ? `Quel chiffre se dit « ${step.digit.translitteration} » (${step.digit.nom_arabe}) ?`
    : [step.exercise.question, step.exercise.arabe].filter(Boolean).join(" · ") || step.exercise.consigne;
  const answer = typeof step.answer === "string" ? step.answer : "";
  return { front, back: [answer, step.exercise.explication].filter(Boolean).join(" — ") || "À revoir" };
}

function reshuffleSteps<T extends { id: string }>(steps: T[], previous: T[], random: RandomSource): T[] {
  const shuffled = shuffle(steps, random);
  return shuffled.length > 1 && shuffled.every((step, index) => step.id === previous[index]?.id) ? [...shuffled.slice(1), shuffled[0]] : shuffled;
}

export function LearningSession({ lesson, random = Math.random, onComplete, onContinue = () => undefined, continueLabel }: { lesson: Lesson; random?: RandomSource; onComplete(summary: Completion, results: ExerciseResult[]): void | Promise<void>; onContinue?: () => void; continueLabel?: string }) {
  const [queue, setQueue] = useState(() => buildLessonSession(lesson, random));
  const [position, setPosition] = useState(0);
  const [progress, setProgress] = useState<SessionProgress>(() => createSessionProgress(queue.filter((step) => step.stage !== "discover").length));
  const [results, setResults] = useState<ExerciseResult[]>([]);
  const [attempts, setAttempts] = useState<Record<string, number>>({});
  const [feedback, setFeedback] = useState<{ result: ExerciseResult; gainedXp: number; fast: boolean; explanation?: string } | null>(null);
  const [completion, setCompletion] = useState<Completion | null>(null);
  const persisted = useRef(false);
  const stepShownAt = useRef(0);
  const step = queue[position];
  // Timed from when a step appears; used only to award the fast-answer bonus.
  useEffect(() => { stepShownAt.current = performance.now(); }, [position, queue]);

  if (completion) return <SessionResult summary={completion} onContinue={onContinue} onRetry={retryChallenge} continueLabel={continueLabel} />;
  if (!step) return <p className="text-muted">Cette leçon ne contient aucune étape exploitable.</p>;

  function advance() {
    const next = position + 1;
    setFeedback(null);
    if (next < queue.length) setPosition(next);
    else {
      const summary = buildSessionSummary(progress);
      setCompletion(summary);
      if (!persisted.current) {
        persisted.current = true;
        void onComplete(summary, results);
      }
    }
  }

  function retryChallenge() {
    const previous = queue.filter((item) => item.stage === "challenge");
    const challenge = reshuffleSteps(buildLessonSession(lesson, random).filter((item) => item.stage === "challenge"), previous, random);
    setQueue(challenge);
    setPosition(0);
    setProgress(createSessionProgress(challenge.length));
    setResults([]);
    setAttempts({});
    setFeedback(null);
    setCompletion(null);
  }

  function answer(value: unknown) {
    if (!step.exercise) return;
    const scored = scoreExercise(step.exercise, value);
    const review = buildReviewContent(step);
    const result: ExerciseResult = {
      ...scored,
      reviewFront: review.front,
      reviewBack: review.back,
    };
    const retry = (attempts[step.id] ?? 0) > 0;
    // Only quick recall counts: tracing, assembling and matching take time by nature.
    const timed = step.exercise.type !== "tracage" && step.exercise.type !== "appariement" && !step.variant;
    const fast = timed && performance.now() - stepShownAt.current <= FAST_ANSWER_MS;
    const nextProgress = recordSessionAnswer(progress, { stepId: step.id, skill: step.skill, correct: result.correct, retry, scored: !result.skipped, fast });
    setAttempts((current) => ({ ...current, [step.id]: (current[step.id] ?? 0) + 1 }));
    setProgress(nextProgress);
    setResults((current) => [...current, result]);
    if (!result.correct && canRetry(step.id, nextProgress)) {
      setQueue((current) => [...current, { ...step, choices: reshuffleChoices(step.choices, random) }]);
    }
    setFeedback({ result, gainedXp: nextProgress.xp - progress.xp, fast: nextProgress.fastAnswers > progress.fastAnswers, explanation: step.exercise.explication });
  }

  return (
    <div data-testid="session-step" data-step-id={step.id}>
      <SessionHeader stage={step.stage} position={position + 1} total={queue.length} combo={progress.combo} xp={progress.xp} />
      <Fragment key={`${step.id}:${position}`}>{step.stage === "discover" && step.letter ? <LetterDiscovery letter={step.letter} onContinue={advance} /> : step.stage === "discover" && step.digit ? <DigitDiscovery digit={step.digit} onContinue={advance} /> : step.exercise?.type === "tracage" ? <TraceExercise exercise={step.exercise} onAnswer={answer} disabled={feedback !== null} dictation={step.variant === "dictation"} /> : step.variant === "assembly" && step.exercise ? <AssemblyExercise exercise={step.exercise} tiles={step.choices ?? []} onAnswer={answer} disabled={feedback !== null} /> : step.exercise?.type === "appariement" ? <MatchingExercise exercise={step.exercise} onAnswer={answer} disabled={feedback !== null} /> : step.exercise ? <ChoiceExercise exercise={step.exercise} choices={step.choices} onAnswer={answer} disabled={feedback !== null} /> : null}</Fragment>
      {feedback && <div role="status" className={`animate-sheet fixed inset-x-0 bottom-0 z-50 mx-auto max-w-[430px] border-t p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] ${feedback.result.skipped ? "border-line bg-surface" : feedback.result.correct ? "border-mastery/30 bg-success-soft" : "border-saffron/30 bg-warning-soft"}`}>
        <div className="flex gap-3"><span className={`grid size-9 shrink-0 place-items-center rounded-full text-white ${feedback.result.skipped ? "bg-muted" : feedback.result.correct ? "animate-badge-pop bg-mastery" : "animate-shake bg-saffron"}`}>{feedback.result.skipped ? <Minus size={20} /> : feedback.result.correct ? <Check size={20} /> : <X size={20} />}</span><div><strong>{feedback.result.skipped ? "Étape non notée" : feedback.result.correct ? "Bonne réponse !" : "On reprend ensemble"}</strong><p className="relative mt-1 text-sm font-semibold">{feedback.gainedXp > 0 && <span aria-hidden className="xp-float-ghost -top-5 left-0 rounded-full bg-mastery px-2 text-xs font-bold text-white">+{feedback.gainedXp} XP</span>}{feedback.gainedXp > 0 ? `+${feedback.gainedXp} XP${feedback.fast ? " · Rapide !" : ""} · Série ${progress.combo}` : `Série ${progress.combo}`}</p>{feedback.explanation && !feedback.result.skipped && <p className="mt-1 text-sm leading-5 text-ink/75">{feedback.explanation}</p>}</div></div>
        <button type="button" onClick={advance} className="btn-3d btn-primary mt-4 min-h-12 w-full rounded-2xl bg-primary font-semibold text-on-primary">Continuer</button>
      </div>}
    </div>
  );
}
