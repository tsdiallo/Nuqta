import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { notFound } from "next/navigation";
import raw from "../../../../../public/data/curriculum_arabe.json";
import { parseCurriculum } from "@/features/curriculum/schema";
import { ProgressGate } from "@/components/navigation/progress-gate";
import { LevelTitle } from "@/features/progress/level-path";
import { MixedText } from "@/components/arabic/mixed-text";

const levels = parseCurriculum(raw).niveaux;

export default async function LevelPage(props: PageProps<"/parcours/[levelId]">) {
  const { levelId } = await props.params;
  const level = levels.find((entry) => entry.id === levelId);
  if (!level) notFound();
  const lessons = level.unites.flatMap((unit) => unit.lecons.map((lesson) => ({ ...lesson, unitTitle: unit.titre })));
  return <ProgressGate prerequisiteIds={level.prerequis}><div><Link href="/parcours" className="inline-flex min-h-12 items-center text-sm font-semibold">← Parcours</Link><p className="mt-5 text-xs font-semibold uppercase tracking-[0.12em] text-saffron">Niveau {level.niveau}</p><LevelTitle as="h1" title={level.titre} className="mt-2 block font-serif text-3xl font-bold" /><p className="mt-3 leading-6 text-muted">{level.description}</p><div className="mt-8 space-y-3">{lessons.map((lesson, index) => <Link key={lesson.id} href={`/lecon/${lesson.id}`} prefetch={false} className="flex min-h-20 items-center gap-4 rounded-2xl border border-line bg-surface p-4"><span className="grid size-10 place-items-center rounded-full bg-saffron font-bold text-ink">{index + 1}</span><span className="min-w-0 flex-1"><small className="text-muted">{lesson.unitTitle}</small><MixedText as="strong" className="mt-1 block">{lesson.titre}</MixedText></span><ChevronRight size={19} /></Link>)}</div><Link href={`/test/${level.id}`} className="mt-7 flex min-h-14 items-center justify-center rounded-2xl bg-ink px-5 font-semibold text-paper">Passer le test · 80 % requis</Link></div></ProgressGate>;
}
