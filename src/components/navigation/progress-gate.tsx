"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useLearningStore } from "@/stores/use-learning-store";

export function ProgressGate({ prerequisiteIds, requiredLessonIds = [], openLessonId, children }: { prerequisiteIds: string[]; requiredLessonIds?: string[]; openLessonId?: string; children: ReactNode }) {
  const hydrated = useLearningStore((state) => state.hydrated);
  const learning = useLearningStore((state) => state.learning);
  if (!hydrated) return <main className="mx-auto min-h-dvh w-full max-w-[430px] p-6"><p className="text-muted">Chargement de votre progression…</p></main>;
  // A lesson the learner already completed stays open even if an earlier one is not done.
  const lessonsDone = requiredLessonIds.every((id) => learning.lessonProgress[id]?.completed) || (openLessonId !== undefined && learning.lessonProgress[openLessonId]?.completed === true);
  const allowed = prerequisiteIds.every((id) => learning.levelTests[id]?.passed) && lessonsDone;
  if (!allowed) return <main className="mx-auto min-h-dvh w-full max-w-[430px] p-6"><h1 className="font-serif text-3xl font-bold">Étape encore verrouillée</h1><p className="mt-3 leading-6 text-muted">Terminez les étapes précédentes pour poursuivre ce parcours.</p><Link href="/parcours" className="btn-3d btn-primary mt-7 inline-flex min-h-14 items-center rounded-2xl bg-primary px-5 font-semibold text-on-primary">Retour au parcours</Link></main>;
  return children;
}
