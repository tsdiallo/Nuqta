"use client";

import { useState } from "react";
import Link from "next/link";
import type { Level } from "@/features/curriculum/schema";
import { buildLevelTest, calculateLevelScore, penalizeSkipped } from "@/features/progress/level-test";
import { useLearningStore } from "@/stores/use-learning-store";
import { ExerciseRunner } from "./exercise-runner";
import { exerciseXp } from "./lesson-client";

export function LevelTestRunner({ level }: { level: Level }) {
  const [seed] = useState(() => `${level.id}-${Date.now()}`);
  const [result, setResult] = useState<ReturnType<typeof calculateLevelScore> | null>(null);
  const submitLevelTest = useLearningStore((state) => state.submitLevelTest);
  const recordExerciseErrors = useLearningStore((state) => state.recordExerciseErrors);
  const exercises = buildLevelTest(level, seed);

  if (result) return (
    <section className="pt-10 text-center">
      <div className={`mx-auto grid size-32 place-items-center rounded-full border-[10px] ${result.passed ? "border-mastery" : "border-saffron"}`}><strong className="font-serif text-3xl">{Math.round(result.score * 100)}%</strong></div>
      <h2 className="mt-7 font-serif text-3xl font-bold">{result.passed ? "Niveau maîtrisé" : "Presque !"}</h2>
      <p className="mx-auto mt-3 max-w-xs leading-6 text-muted">{result.passed ? "Le niveau suivant est maintenant disponible." : "Révisez les notions signalées, puis retentez le test à votre rythme."}</p>
      {result.weakTags.length > 0 && <p className="mt-4 text-sm text-muted">{result.weakTags.length} notion(s) à renforcer</p>}
      <Link href={result.passed ? "/parcours" : "/revisions"} className="btn-3d btn-primary mt-8 inline-flex min-h-14 w-full items-center justify-center rounded-2xl bg-primary px-5 font-semibold text-on-primary">{result.passed ? "Continuer le parcours" : "Réviser mes erreurs"}</Link>
    </section>
  );

  if (exercises.length === 0) return <p className="rounded-2xl bg-surface p-5 text-muted">Aucune question compatible n’est disponible pour ce test.</p>;

  return <ExerciseRunner exercises={exercises} retryMistakes={false} onComplete={async (rawResults) => {
    const results = penalizeSkipped(rawResults, exercises);
    const next = calculateLevelScore(results);
    await submitLevelTest(level.id, next.score, exerciseXp(results));
    const errors = results.filter((entry) => !entry.correct).map((entry) => {
      const exercise = exercises.find((candidate) => candidate.id === entry.exerciseId);
      return { exerciseId: entry.exerciseId, front: exercise?.arabe ?? exercise?.question ?? "Exercice", back: exercise?.explication ?? String(exercise?.reponse ?? "À revoir") };
    });
    if (errors.length) await recordExerciseErrors(errors);
    setResult(next);
  }} />;
}
