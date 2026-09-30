import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { notFound } from "next/navigation";
import raw from "../../../../public/data/curriculum_arabe.json";
import { parseCurriculum } from "@/features/curriculum/schema";
import { LevelTestRunner } from "@/components/exercises/level-test-runner";
import { ProgressGate } from "@/components/navigation/progress-gate";
import { BACK, PageTransition } from "@/components/navigation/page-transition";

const levels = parseCurriculum(raw).niveaux;

export function generateStaticParams() {
  return levels.map((level) => ({ levelId: level.id }));
}

export default async function LevelTestPage(props: PageProps<"/test/[levelId]">) {
  const { levelId } = await props.params;
  const level = levels.find((entry) => entry.id === levelId);
  if (!level) notFound();
  const lessonIds = level.unites.flatMap((unit) => unit.lecons.map((lesson) => lesson.id));
  return <ProgressGate prerequisiteIds={level.prerequis} requiredLessonIds={lessonIds}><PageTransition><main className="mx-auto min-h-dvh w-full max-w-[430px] px-5 pb-28 pt-5"><header className="flex items-center gap-3 border-b border-line pb-4"><Link href={`/parcours/${level.id}`} transitionTypes={BACK} aria-label="Retour au niveau" className="grid size-12 place-items-center"><ArrowLeft /></Link><div><p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted">Test de passage · seuil 80 %</p><h1 className="font-serif text-xl font-bold">{level.test_de_passage.titre}</h1></div></header><section className="mt-6"><LevelTestRunner level={level} /></section></main></PageTransition></ProgressGate>;
}
