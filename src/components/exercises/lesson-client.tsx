"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Lesson } from "@/features/curriculum/schema";
import { useLearningStore } from "@/stores/use-learning-store";
import { ExerciseRunner } from "./exercise-runner";
import { LessonCourse } from "./lesson-course";
import { buildLessonSlides } from "@/features/curriculum/lesson-content";
import { LearningSession } from "@/components/learning/learning-session";
import type { ExerciseResult } from "@/features/progress/scoring";

// Same reward as a first-try answer in a letter session.
export function exerciseXp(results: ExerciseResult[]) {
  return results.filter((result) => result.correct && !result.skipped).length * 10;
}

export function learningSessionReviewErrors(results: ExerciseResult[]) {
  return results.filter((result) => !result.correct).map((result) => ({ exerciseId: result.exerciseId, front: result.reviewFront ?? "Exercice de lettre", back: result.reviewBack ?? "À revoir" }));
}

export function LessonClient({ lesson }: { lesson: Lesson }) {
  const [phase, setPhase] = useState<"course" | "practice">("course");
  const [started, setStarted] = useState(false);
  const completeLesson = useLearningStore((state) => state.completeLesson);
  const completeLearningSession = useLearningStore((state) => state.completeLearningSession);
  const recordExerciseErrors = useLearningStore((state) => state.recordExerciseErrors);
  const router = useRouter();
  const slides = buildLessonSlides(lesson);
  if (lesson.lettres.length > 0 || lesson.chiffres.length > 0) return <LearningSession lesson={lesson} onComplete={async (summary, results) => {
    await completeLearningSession({ lessonId: lesson.id, score: summary.score, contentIds: [...lesson.lettres.map((letter) => letter.id), ...lesson.chiffres.map((digit) => digit.id)], xp: summary.xp, bestCombo: summary.bestCombo, skills: summary.skills });
    const errors = learningSessionReviewErrors(results);
    if (errors.length) await recordExerciseErrors(errors);
  }} onContinue={() => router.push("/parcours")} />;
  return <><div hidden={phase !== "course"}><LessonCourse title={lesson.titre} slides={slides} actionLabel={started ? "Reprendre les exercices" : "Commencer les exercices"} onStart={() => { setStarted(true); setPhase("practice"); }} /></div><div hidden={phase !== "practice"}><ExerciseRunner exercises={lesson.exercices} onReviewCourse={() => setPhase("course")} onComplete={async (results) => {
    const scored = results.reduce((sum, result) => sum + result.points * result.weight, 0);
    const weights = results.reduce((sum, result) => sum + result.weight, 0);
    await completeLesson(lesson.id, weights ? scored / weights : 0, lesson.lettres.map((letter) => letter.id), exerciseXp(results));
    const errors = results.filter((result) => !result.correct).map((result) => {
      const exercise = lesson.exercices.find((entry) => entry.id === result.exerciseId);
      return { exerciseId: result.exerciseId, front: exercise?.arabe ?? exercise?.question ?? "Exercice", back: exercise?.explication ?? String(exercise?.reponse ?? "À revoir") };
    });
    if (errors.length) await recordExerciseErrors(errors);
    router.push("/parcours");
  }} /></div></>;
}
