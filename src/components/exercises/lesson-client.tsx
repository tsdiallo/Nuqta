"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Lesson } from "@/features/curriculum/schema";
import { useLearningStore } from "@/stores/use-learning-store";
import { ExerciseRunner } from "./exercise-runner";
import { LessonCourse } from "./lesson-course";
import { buildLessonSlides } from "@/features/curriculum/lesson-content";

export function LessonClient({ lesson }: { lesson: Lesson }) {
  const [phase, setPhase] = useState<"course" | "practice">("course");
  const [started, setStarted] = useState(false);
  const completeLesson = useLearningStore((state) => state.completeLesson);
  const recordExerciseErrors = useLearningStore((state) => state.recordExerciseErrors);
  const router = useRouter();
  const slides = buildLessonSlides(lesson);
  return <><div hidden={phase !== "course"}><LessonCourse title={lesson.titre} slides={slides} actionLabel={started ? "Reprendre les exercices" : "Commencer les exercices"} onStart={() => { setStarted(true); setPhase("practice"); }} /></div><div hidden={phase !== "practice"}><ExerciseRunner exercises={lesson.exercices} onReviewCourse={() => setPhase("course")} onComplete={async (results) => {
    const scored = results.reduce((sum, result) => sum + result.points * result.weight, 0);
    const weights = results.reduce((sum, result) => sum + result.weight, 0);
    await completeLesson(lesson.id, weights ? scored / weights : 0, lesson.lettres.map((letter) => letter.id));
    const errors = results.filter((result) => !result.correct).map((result) => {
      const exercise = lesson.exercices.find((entry) => entry.id === result.exerciseId);
      return { exerciseId: result.exerciseId, front: exercise?.arabe ?? exercise?.question ?? "Exercice", back: exercise?.explication ?? String(exercise?.reponse ?? "À revoir") };
    });
    if (errors.length) await recordExerciseErrors(errors);
    router.push("/parcours");
  }} /></div></>;
}
