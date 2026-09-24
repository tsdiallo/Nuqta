"use client";

import Link from "next/link";
import { ArrowRight, Clock3, CloudOff, Play } from "lucide-react";
import { useLearningStore } from "@/stores/use-learning-store";
import type { Level } from "@/features/curriculum/schema";
import { getNextLessonId, getOverallMastery } from "./model";

export function HomeDashboard({ levels }: { levels: Level[] }) {
  const learning = useLearningStore((state) => state.learning);
  const storageMode = useLearningStore((state) => state.storageMode);
  const nextLesson = getNextLessonId(learning, levels) ?? levels[0]?.unites[0]?.lecons[0]?.id;
  const mastery = Math.round(getOverallMastery(learning) * 100);
  const firstName = learning.profile.firstName;

  return (
    <div>
      <header className="flex items-center justify-between">
        <span className="font-serif text-2xl font-bold tracking-tight">Nuqta</span>
        <span className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-surface px-3 text-xs font-semibold text-muted"><CloudOff size={16} /> {storageMode === "temporary" ? "Session locale" : "Prêt hors ligne"}</span>
      </header>
      <section className="relative mt-9 overflow-hidden">
        <span className="absolute right-1 top-2 size-8 rounded-full bg-saffron/90" />
        <h1 className="font-serif text-[2rem] font-bold leading-tight">{firstName ? <>Bonjour, {firstName}</> : "Bonjour"}</h1>
        <p className="mt-2 max-w-[18rem] text-[1.02rem] leading-6 text-muted">Un peu d’arabe aujourd’hui ?<br />5 à 10 minutes suffisent.</p>
      </section>
      <Link href={nextLesson ? `/lecon/${nextLesson}` : "/parcours"} className="mt-8 flex min-h-24 items-center gap-4 rounded-[1.35rem] bg-ink px-5 text-paper shadow-[0_12px_30px_rgba(8,46,74,0.2)]">
        <span className="grid size-12 place-items-center rounded-full bg-saffron text-ink"><Play size={21} fill="currentColor" /></span>
        <span className="min-w-0 flex-1"><strong className="block font-serif text-xl">Continuer</strong><span className="mt-1 block text-sm text-paper/75">Première étape · sens de lecture</span></span>
        <ArrowRight aria-hidden />
      </Link>
      <section className="mt-9">
        <h2 className="font-serif text-xl font-bold">Ma progression</h2>
        <div className="mt-4 flex items-center gap-5">
          <div className="grid size-24 shrink-0 place-items-center rounded-full" style={{ background: `conic-gradient(var(--mastery) ${mastery}%, var(--line) 0)` }}><div className="grid size-[4.7rem] place-items-center rounded-full bg-paper font-serif text-lg font-bold">{mastery}%</div></div>
          <div><strong className="text-lg">Maîtrise globale</strong><p className="mt-1 text-sm leading-5 text-muted">Chaque exercice réussi renforce durablement vos lettres.</p></div>
        </div>
      </section>
      <section className="mt-9 border-t border-line pt-6">
        <h2 className="font-serif text-xl font-bold">Prochaine révision</h2>
        <div className="mt-4 flex items-center gap-4"><span className="grid size-12 place-items-center rounded-full bg-surface"><Clock3 size={22} /></span><div><strong>Dans un moment</strong><p className="mt-1 text-sm text-muted">Quelques minutes suffiront.</p></div></div>
      </section>
    </div>
  );
}
