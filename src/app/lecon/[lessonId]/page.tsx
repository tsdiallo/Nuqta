import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { notFound } from "next/navigation";
import raw from "../../../../public/data/curriculum_arabe.json";
import { buildCurriculumIndex } from "@/features/curriculum/indexer";
import { parseCurriculum } from "@/features/curriculum/schema";
import { LessonClient } from "@/components/exercises/lesson-client";
import { ProgressGate } from "@/components/navigation/progress-gate";
import { previousLessonIds } from "@/features/progress/lesson-path";
import { MixedText } from "@/components/arabic/mixed-text";
import { BACK, PageTransition } from "@/components/navigation/page-transition";

const curriculum = parseCurriculum(raw);
const index = buildCurriculumIndex(curriculum);

// Every lesson is a static page, so the mobile app can embed them (static export).
export function generateStaticParams() {
  return [...index.lessons.keys()].map((lessonId) => ({ lessonId }));
}

export default async function LessonPage(props: PageProps<"/lecon/[lessonId]">) {
  const { lessonId } = await props.params;
  const lesson = index.lessons.get(lessonId);
  if (!lesson) notFound();
  const level = curriculum.niveaux.find((candidate) => candidate.unites.some((unit) => unit.lecons.some((entry) => entry.id === lessonId)));
  if (!level) notFound();
  return (
    <ProgressGate prerequisiteIds={level.prerequis} requiredLessonIds={previousLessonIds(level, lessonId)} openLessonId={lessonId}><PageTransition><main className="mx-auto min-h-dvh w-full max-w-[430px] px-5 pb-32 pt-5">
      <header className="flex items-center gap-3 border-b border-line pb-4"><Link href="/parcours" transitionTypes={BACK} aria-label="Retour au parcours" className="grid size-12 place-items-center rounded-full"><ArrowLeft /></Link><div><p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted">Leçon</p><MixedText as="h1" className="font-serif text-xl font-bold">{lesson.titre}</MixedText></div></header>
      <section className="mt-6"><LessonClient lesson={lesson} /></section>
    </main></PageTransition></ProgressGate>
  );
}
