"use client";

import Link from "next/link";
import { Check, Crown, LockKeyhole, Play } from "lucide-react";
import type { Level } from "@/features/curriculum/schema";
import { MixedText } from "@/components/arabic/mixed-text";
import { InfoTip } from "@/components/ui/info-tip";
import { useLearningStore } from "@/stores/use-learning-store";
import { buildLessonPath, pathOffset, type LessonNode, type LevelPathModel } from "./lesson-path";
import { FORWARD } from "@/components/navigation/page-transition";

const STATUS_LABEL: Record<LessonNode["status"], string> = { done: "terminée", current: "leçon en cours", locked: "verrouillée" };

export function LessonPathView({ level }: { level: Level }) {
  const learning = useLearningStore((state) => state.learning);
  return <LessonPath levelId={level.id} path={buildLessonPath(level, learning)} />;
}

export function LessonPath({ levelId, path }: { levelId: string; path: LevelPathModel }) {
  const ratio = path.total ? path.completed / path.total : 0;
  return (
    <div className="mt-7">
      <div className="flex items-center justify-between text-xs font-semibold text-muted"><span>{path.completed}/{path.total} leçons terminées</span><span className="flex items-center gap-1">{Math.round(ratio * 100)} %<InfoTip label="Le chemin des leçons"><span className="block">La pastille <strong>jaune</strong> est la leçon à faire maintenant ; les <strong>vertes</strong> sont terminées et restent ouvertes pour réviser.</span><span className="mt-1 block">Les leçons grises s’ouvrent une à une. Tout en bas, le test de passage (80 %) donne une couronne et ouvre le niveau suivant.</span></InfoTip></span></div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-line/70"><div className="h-full rounded-full bg-mastery" style={{ width: `${ratio * 100}%` }} /></div>
      {path.units.map((unit, index) => (
        <section key={unit.id} aria-labelledby={`unit-title-${unit.id}`} className="mt-8">
          <div className="btn-primary rounded-[1.35rem] px-5 py-4">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-on-primary/70">Unité {index + 1}</p>
            <h2 id={`unit-title-${unit.id}`} className="mt-1 font-serif text-lg font-bold"><MixedText>{unit.title}</MixedText></h2>
          </div>
          <ol aria-label={`Leçons de l’unité ${index + 1}`} className="flex flex-col items-center gap-7 py-7">
            {unit.lessons.map((lesson) => <li key={lesson.id} style={{ transform: `translateX(${pathOffset(lesson.position)}rem)` }}><LessonNodeLink lesson={lesson} /></li>)}
          </ol>
        </section>
      ))}
      <TestNode levelId={levelId} test={path.test} />
    </div>
  );
}

function LessonNodeLink({ lesson }: { lesson: LessonNode }) {
  const circle = lesson.status === "done"
    ? "bg-mastery text-white shadow-[0_5px_0_var(--mastery-shadow)]"
    : lesson.status === "current"
      ? "bg-saffron text-ink shadow-[0_5px_0_var(--saffron-shadow)]"
      : "bg-locked text-muted shadow-[0_5px_0_var(--locked-shadow)]";
  const label = `Leçon ${lesson.position} : ${lesson.title}, ${STATUS_LABEL[lesson.status]}`;
  const content = (
    <>
      {lesson.status === "current" && <span aria-hidden className="mb-2 rounded-xl glass px-3 py-1 text-xs font-bold text-ink shadow-sm">Commencer</span>}
      <span aria-hidden className={`relative grid size-[4.25rem] place-items-center rounded-full transition group-active:translate-y-1 group-active:shadow-none ${circle}`}>
        {lesson.status === "current" && <span className="absolute -inset-1.5 rounded-full border-4 border-saffron/40 motion-safe:animate-pulse" />}
        {lesson.status === "done" ? <Check size={28} strokeWidth={3} /> : lesson.status === "current" ? <Play size={26} fill="currentColor" /> : <LockKeyhole size={22} />}
      </span>
      <MixedText className={`mt-3 block text-xs font-semibold leading-4 ${lesson.status === "locked" ? "text-muted" : "text-ink"}`}>{lesson.title}</MixedText>
      {lesson.status === "done" && lesson.score !== undefined && <span aria-hidden className="mt-1 text-[0.7rem] text-muted">{Math.round(lesson.score * 100)} %</span>}
    </>
  );
  if (lesson.status === "locked") return <a role="link" aria-disabled="true" aria-label={label} className="flex w-36 cursor-not-allowed flex-col items-center text-center">{content}</a>;
  return <Link href={`/lecon/${lesson.id}`} transitionTypes={FORWARD} prefetch={false} aria-label={label} aria-current={lesson.status === "current" ? "step" : undefined} className="group flex w-36 flex-col items-center text-center">{content}</Link>;
}

function TestNode({ levelId, test }: { levelId: string; test: LevelPathModel["test"] }) {
  const body = (
    <>
      <span aria-hidden className={`grid size-[4.75rem] place-items-center rounded-full ${test.status === "passed" ? "bg-saffron text-ink shadow-[0_5px_0_var(--saffron-shadow)]" : test.status === "available" ? "bg-primary text-on-primary shadow-[0_5px_0_var(--ink-shadow)]" : "bg-locked text-muted shadow-[0_5px_0_var(--locked-shadow)]"}`}>
        {test.status === "locked" ? <LockKeyhole size={24} /> : <Crown size={30} fill={test.status === "passed" ? "currentColor" : "none"} />}
      </span>
      <strong className="mt-3 block font-serif text-lg">Test de passage</strong>
      <span className="mt-1 block text-xs text-muted">
        {test.status === "passed" ? `Couronne obtenue · meilleur score ${Math.round((test.bestScore ?? 0) * 100)} %` : test.status === "available" ? "Réussissez 80 % pour gagner la couronne" : "Terminez toutes les leçons pour le débloquer"}
      </span>
    </>
  );
  const label = `Test de passage, ${test.status === "passed" ? "couronne obtenue" : test.status === "available" ? "disponible" : "verrouillé"}`;
  return (
    <div className="mt-2 flex flex-col items-center border-t border-line pt-8 text-center">
      {test.status === "locked"
        ? <div role="group" aria-label={label} className="flex flex-col items-center opacity-80">{body}</div>
        : <Link href={`/test/${levelId}`} transitionTypes={FORWARD} aria-label={label} className="flex flex-col items-center">{body}</Link>}
    </div>
  );
}
