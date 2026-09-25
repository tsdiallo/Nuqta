"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Lesson, Letter } from "@/features/curriculum/schema";
import { selectPracticeLetters } from "@/features/progress/practice";
import { useLearningStore } from "@/stores/use-learning-store";
import { LearningSession } from "@/components/learning/learning-session";

export const PRACTICE_LESSON_ID = "entrainement";

// Rendered behind ProgressGate, so the store is hydrated when the letters are chosen.
export function PracticeClient({ letters }: { letters: Letter[] }) {
  const router = useRouter();
  const completePractice = useLearningStore((state) => state.completePractice);
  const [lesson] = useState<Lesson>(() => ({ id: PRACTICE_LESSON_ID, titre: "Entraînement", lettres: selectPracticeLetters(useLearningStore.getState().learning, letters), chiffres: [], exercices: [] }));

  if (lesson.lettres.length === 0) return (
    <div className="rounded-[1.5rem] border border-line bg-surface p-6 text-center">
      <h2 className="font-serif text-xl font-bold">Pas encore de lettres à renforcer</h2>
      <p className="mt-2 text-sm leading-6 text-muted">Terminez une première leçon de lettres : l’entraînement reprendra ensuite celles qui vous résistent le plus.</p>
      <Link href="/parcours" className="mt-6 inline-flex min-h-12 items-center rounded-2xl bg-primary px-5 font-semibold text-on-primary">Voir le parcours</Link>
    </div>
  );

  return <LearningSession lesson={lesson} onComplete={(summary) => completePractice({ score: summary.score, contentIds: lesson.lettres.map((letter) => letter.id), xp: summary.xp, bestCombo: summary.bestCombo, skills: summary.skills })} onContinue={() => router.push("/")} continueLabel="Retour à l’accueil" />;
}
