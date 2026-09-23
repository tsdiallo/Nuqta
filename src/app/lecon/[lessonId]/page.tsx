import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { notFound } from "next/navigation";
import raw from "../../../../public/data/curriculum_arabe.json";
import { buildCurriculumIndex } from "@/features/curriculum/indexer";
import { parseCurriculum } from "@/features/curriculum/schema";
import { LessonClient } from "@/components/exercises/lesson-client";

const index = buildCurriculumIndex(parseCurriculum(raw));

export default async function LessonPage(props: PageProps<"/lecon/[lessonId]">) {
  const { lessonId } = await props.params;
  const lesson = index.lessons.get(lessonId);
  if (!lesson) notFound();
  return (
    <main className="mx-auto min-h-dvh w-full max-w-[430px] bg-paper px-5 pb-32 pt-5">
      <header className="flex items-center gap-3 border-b border-line pb-4"><Link href="/parcours" aria-label="Retour au parcours" className="grid size-12 place-items-center rounded-full"><ArrowLeft /></Link><div><p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted">Leçon</p><h1 className="font-serif text-xl font-bold">{lesson.titre}</h1></div></header>
      <section className="mt-6"><LessonClient lesson={lesson} /></section>
    </main>
  );
}
