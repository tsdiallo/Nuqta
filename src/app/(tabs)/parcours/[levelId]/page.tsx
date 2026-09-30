import Link from "next/link";
import { notFound } from "next/navigation";
import raw from "../../../../../public/data/curriculum_arabe.json";
import { parseCurriculum } from "@/features/curriculum/schema";
import { ProgressGate } from "@/components/navigation/progress-gate";
import { LevelTitle } from "@/features/progress/level-path";
import { LessonPathView } from "@/features/progress/lesson-path-view";
import { BACK } from "@/components/navigation/page-transition";

const levels = parseCurriculum(raw).niveaux;

export function generateStaticParams() {
  return levels.map((level) => ({ levelId: level.id }));
}

export default async function LevelPage(props: PageProps<"/parcours/[levelId]">) {
  const { levelId } = await props.params;
  const level = levels.find((entry) => entry.id === levelId);
  if (!level) notFound();
  return <ProgressGate prerequisiteIds={level.prerequis}><div><Link href="/parcours" transitionTypes={BACK} className="inline-flex min-h-12 items-center text-sm font-semibold">← Parcours</Link><p className="mt-5 text-xs font-semibold uppercase tracking-[0.12em] text-saffron">Niveau {level.niveau}</p><LevelTitle as="h1" title={level.titre} className="mt-2 block font-serif text-3xl font-bold" /><p className="mt-3 leading-6 text-muted">{level.description}</p><LessonPathView level={level} /></div></ProgressGate>;
}
