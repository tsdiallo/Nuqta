"use client";

import { useRouter } from "next/navigation";
import type { Lesson } from "@/features/curriculum/schema";
import { useLearningStore } from "@/stores/use-learning-store";
import { ExerciseRunner } from "./exercise-runner";

export function LessonClient({ lesson }: { lesson: Lesson }) {
  const completeLesson = useLearningStore((state) => state.completeLesson);
  const router = useRouter();
  return <ExerciseRunner exercises={lesson.exercices} onComplete={async (results) => {
    const scored = results.reduce((sum, result) => sum + result.points * result.weight, 0);
    const weights = results.reduce((sum, result) => sum + result.weight, 0);
    await completeLesson(lesson.id, weights ? scored / weights : 0);
    router.push("/parcours");
  }} />;
}
