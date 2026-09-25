"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, BookOpenText, Clock3, CloudOff, Dumbbell, Flame, PenLine, Play, Snowflake } from "lucide-react";
import { useLearningStore } from "@/stores/use-learning-store";
import type { Level } from "@/features/curriculum/schema";
import { MixedText } from "@/components/arabic/mixed-text";
import { formatUntil, summarizeReviews } from "@/features/srs/review-summary";
import { getStreak, getTodayXp } from "./activity";
import { getNextLessonId, getOverallMastery } from "./model";

function findLessonTitle(levels: Level[], lessonId: string | undefined): string | undefined {
  for (const level of levels) for (const unit of level.unites) for (const lesson of unit.lecons) if (lesson.id === lessonId) return lesson.titre;
  return undefined;
}

export function HomeDashboard({ levels }: { levels: Level[] }) {
  const learning = useLearningStore((state) => state.learning);
  const storageMode = useLearningStore((state) => state.storageMode);
  const hydrated = useLearningStore((state) => state.hydrated);
  const nextLesson = getNextLessonId(learning, levels) ?? levels[0]?.unites[0]?.lecons[0]?.id;
  const nextLessonTitle = findLessonTitle(levels, nextLesson);
  const mastery = Math.round(getOverallMastery(learning) * 100);
  const firstName = learning.profile.firstName;

  return (
    <div>
      <header className="flex items-center justify-between gap-3">
        <span className="font-serif text-2xl font-bold tracking-tight">Nuqta</span>
        <span className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-surface px-3 text-xs font-semibold text-muted"><CloudOff size={16} /> {storageMode === "temporary" ? "Session locale" : "Prêt hors ligne"}</span>
      </header>
      <section className="relative mt-9 overflow-hidden">
        <span className="absolute right-1 top-2 size-8 rounded-full bg-saffron/90" />
        <h1 className="font-serif text-[2rem] font-bold leading-tight">{firstName ? <>Bonjour, {firstName}</> : "Bonjour"}</h1>
        <p className="mt-2 max-w-[18rem] text-[1.02rem] leading-6 text-muted">Un peu d’arabe aujourd’hui ?<br />5 à 10 minutes suffisent.</p>
      </section>
      {hydrated && <DailyProgress />}
      <Link href={nextLesson ? `/lecon/${nextLesson}` : "/parcours"} className="mt-8 flex min-h-24 items-center gap-4 rounded-[1.35rem] bg-primary px-5 text-on-primary shadow-[0_12px_30px_rgba(8,46,74,0.2)]">
        <span className="grid size-12 shrink-0 place-items-center rounded-full bg-saffron text-ink"><Play size={21} fill="currentColor" /></span>
        <span className="min-w-0 flex-1"><strong className="block font-serif text-xl">Continuer</strong>{nextLessonTitle && <MixedText className="mt-1 block truncate text-sm text-on-primary/75">{nextLessonTitle}</MixedText>}</span>
        <ArrowRight aria-hidden />
      </Link>
      {hydrated && Object.keys(learning.mastery).length > 0 && (
        <Link href="/entrainement" className="mt-4 flex min-h-20 items-center gap-4 rounded-[1.35rem] border border-line bg-surface px-5">
          <span className="grid size-11 shrink-0 place-items-center rounded-full bg-mastery/15 text-mastery"><Dumbbell size={21} /></span>
          <span className="min-w-0 flex-1"><strong className="block font-serif text-lg">Entraînement</strong><span className="mt-1 block text-sm text-muted">Renforcez vos lettres les plus fragiles</span></span>
          <ArrowRight aria-hidden />
        </Link>
      )}
      <Link href="/ecriture" className="mt-4 flex min-h-20 items-center gap-4 rounded-[1.35rem] border border-line bg-surface px-5">
        <span className="grid size-11 shrink-0 place-items-center rounded-full bg-saffron/20 text-ink"><PenLine size={21} /></span>
        <span className="min-w-0 flex-1"><strong className="block font-serif text-lg">Écrire en arabe</strong><span className="mt-1 block text-sm text-muted">Recopiez et écrivez sous la dictée</span></span>
        <ArrowRight aria-hidden />
      </Link>
      <Link href={hydrated && learning.quran.lastRead ? `/coran/${learning.quran.lastRead.surah}#v${learning.quran.lastRead.verse}` : "/coran"} className="mt-4 flex min-h-20 items-center gap-4 rounded-[1.35rem] border border-line bg-surface px-5">
        <span className="grid size-11 shrink-0 place-items-center rounded-full bg-mastery/15 text-mastery"><BookOpenText size={21} /></span>
        <span className="min-w-0 flex-1"><strong className="block font-serif text-lg">Le Coran</strong><span className="mt-1 block text-sm text-muted">{hydrated && learning.quran.lastRead ? `Reprendre à la sourate ${learning.quran.lastRead.surah}, verset ${learning.quran.lastRead.verse}` : "Lire et écouter, verset par verset"}</span></span>
        <ArrowRight aria-hidden />
      </Link>
      <section className="mt-9">
        <h2 className="font-serif text-xl font-bold">Ma progression</h2>
        <div className="mt-4 flex items-center gap-5">
          <div className="grid size-24 shrink-0 place-items-center rounded-full" style={{ background: `conic-gradient(var(--mastery) ${mastery}%, var(--line) 0)` }}><div className="grid size-[4.7rem] place-items-center rounded-full bg-paper font-serif text-lg font-bold">{mastery}%</div></div>
          <div><strong className="text-lg">Maîtrise globale</strong><p className="mt-1 text-sm leading-5 text-muted">Chaque exercice réussi renforce durablement vos lettres.</p></div>
        </div>
      </section>
      {hydrated && <NextReview />}
    </div>
  );
}

// Rendered only once the local progress is loaded, so the date is the learner's and never the server's.
function DailyProgress() {
  const activity = useLearningStore((state) => state.learning.activity);
  const goal = useLearningStore((state) => state.learning.preferences.dailyGoal);
  const [now] = useState(() => new Date());
  const streak = getStreak(activity, now);
  const todayXp = getTodayXp(activity, now);
  const reached = todayXp >= goal;
  const percent = Math.min(100, Math.round((todayXp / goal) * 100));

  return (
    <section aria-label="Activité du jour" className="mt-7 grid grid-cols-2 gap-3">
      <div className="rounded-[1.35rem] border border-line bg-surface p-4">
        <div className="flex items-center gap-2"><Flame size={22} className={streak.days > 0 ? "text-saffron" : "text-muted"} fill={streak.activeToday ? "currentColor" : "none"} aria-hidden /><strong className="font-serif text-2xl">{streak.days}</strong></div>
        <p className="mt-1 text-sm font-semibold">{streak.days > 1 ? "jours de série" : "jour de série"}</p>
        <p className="mt-1 text-xs leading-4 text-muted">{streak.activeToday ? "Série validée aujourd’hui" : streak.days > 0 ? "Pratiquez aujourd’hui pour la garder" : "Pratiquez pour lancer une série"}</p>
        {streak.freezes > 0 && <p className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-ink/80"><Snowflake size={14} aria-hidden />{streak.freezes} gel{streak.freezes > 1 ? "s" : ""} de série</p>}
      </div>
      <div className="flex items-center gap-3 rounded-[1.35rem] border border-line bg-surface p-4">
        <div role="progressbar" aria-label="Objectif du jour" aria-valuemin={0} aria-valuemax={goal} aria-valuenow={Math.min(todayXp, goal)} className="grid size-14 shrink-0 place-items-center rounded-full" style={{ background: `conic-gradient(var(--mastery) ${percent}%, var(--line) 0)` }}><div className="grid size-11 place-items-center rounded-full bg-surface text-xs font-bold">{percent}%</div></div>
        <div className="min-w-0"><strong className="block text-sm">{reached ? "Objectif atteint !" : "Objectif du jour"}</strong><p className="mt-1 text-xs text-muted">{todayXp} / {goal} XP</p></div>
      </div>
    </section>
  );
}

function NextReview() {
  const cards = useLearningStore((state) => state.learning.srsCards);
  const [now] = useState(() => new Date());
  const { due, nextDue } = summarizeReviews(Object.values(cards), now);
  const title = due > 0 ? `${due} carte${due > 1 ? "s" : ""} à réviser` : nextDue ? `Prochaine carte ${formatUntil(nextDue, now)}` : "Aucune carte pour l’instant";
  const detail = due > 0 ? "Quelques minutes suffiront." : nextDue ? "Vous êtes à jour." : "Vos erreurs reviendront ici au bon moment.";
  const content = <><span className="grid size-12 shrink-0 place-items-center rounded-full bg-surface"><Clock3 size={22} /></span><div className="min-w-0 flex-1"><strong>{title}</strong><p className="mt-1 text-sm text-muted">{detail}</p></div>{due > 0 && <ArrowRight aria-hidden />}</>;

  return (
    <section className="mt-9 border-t border-line pt-6">
      <h2 className="font-serif text-xl font-bold">Prochaine révision</h2>
      {due > 0 ? <Link href="/revisions" className="mt-4 flex items-center gap-4">{content}</Link> : <div className="mt-4 flex items-center gap-4">{content}</div>}
    </section>
  );
}
