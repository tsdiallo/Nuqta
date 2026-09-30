"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, Clock3, CloudOff, Dumbbell, Flame, Hourglass, Play, Snowflake } from "lucide-react";
import { useLearningStore } from "@/stores/use-learning-store";
import type { Level } from "@/features/curriculum/schema";
import { MixedText } from "@/components/arabic/mixed-text";
import { Wordmark } from "@/components/brand/logo";
import { Illustration, type IllustrationName } from "@/components/ui/illustration";
import { InfoTip } from "@/components/ui/info-tip";
import { TiltCard } from "@/components/ui/tilt-card";
import { formatUntil, summarizeReviews } from "@/features/srs/review-summary";
import { getStreak, getTodayXp } from "./activity";
import { QuranGoalsSummary, type GoalSurah } from "@/components/quran/quran-goals";
import { formatStudyTime, weekStudy } from "./study-time";
import { addDays, dayKey } from "./activity";
import { getNextLessonId, getOverallMastery } from "./model";

function findLessonTitle(levels: Level[], lessonId: string | undefined): string | undefined {
  for (const level of levels) for (const unit of level.unites) for (const lesson of unit.lecons) if (lesson.id === lessonId) return lesson.titre;
  return undefined;
}

const FEATURES: { href: string; title: string; text: string; illustration: IllustrationName; tone: string }[] = [
  { href: "/parcours", title: "Parcours", text: "L’alphabet, les voyelles puis les mots, niveau par niveau.", illustration: "path", tone: "from-mastery/20" },
  { href: "/ecriture", title: "Écrire en arabe", text: "Recopiez et écrivez sous la dictée", illustration: "writing", tone: "from-saffron/25" },
  { href: "/coran", title: "Le Coran", text: "Lire et écouter, verset par verset", illustration: "mushaf", tone: "from-mastery/20" },
  { href: "/revisions", title: "Révisions", text: "Vos erreurs reviennent au bon moment.", illustration: "reviews", tone: "from-primary/15" },
];

export function HomeDashboard({ levels, surahs = [] }: { levels: Level[]; surahs?: readonly GoalSurah[] }) {
  const learning = useLearningStore((state) => state.learning);
  const storageMode = useLearningStore((state) => state.storageMode);
  const hydrated = useLearningStore((state) => state.hydrated);
  const nextLesson = getNextLessonId(learning, levels) ?? levels[0]?.unites[0]?.lecons[0]?.id;
  const nextLessonTitle = findLessonTitle(levels, nextLesson);
  const mastery = Math.round(getOverallMastery(learning) * 100);
  const firstName = learning.profile.firstName;
  const lastRead = hydrated ? learning.quran.lastRead : null;
  const features = FEATURES.map((feature) => feature.href === "/coran" && lastRead ? { ...feature, text: `Reprendre à la sourate ${lastRead.surah}, verset ${lastRead.verse}`, href: `/coran/${lastRead.surah}#v${lastRead.verse}` } : feature);

  return (
    <div>
      <header className="flex items-center justify-between gap-3 animate-rise">
        <Wordmark />
        <span className="glass inline-flex min-h-10 items-center gap-2 rounded-full px-3 text-xs font-semibold text-muted"><CloudOff size={15} /> {storageMode === "temporary" ? "Session locale" : "Prêt hors ligne"}</span>
      </header>

      <section className="relative mt-7 flex items-center gap-3 animate-rise" style={{ ["--delay" as string]: "60ms" }}>
        <div className="min-w-0 flex-1">
          <h1 className="font-serif text-[2.1rem] font-bold leading-tight">{firstName ? <>Bonjour, {firstName}</> : "Bonjour"}</h1>
          <p className="mt-2 text-[1.02rem] leading-6 text-muted">Un peu d’arabe aujourd’hui ?<br />5 à 10 minutes suffisent.</p>
        </div>
        <Illustration name="inkPot" size={124} priority />
      </section>

      {hydrated && <DailyProgress />}

      <TiltCard className="mt-6 rounded-[1.6rem] animate-rise" style={{ ["--delay" as string]: "160ms" }}>
        <Link href={nextLesson ? `/lecon/${nextLesson}` : "/parcours"} className="btn-3d btn-primary flex min-h-24 items-center gap-4 rounded-[1.6rem] px-5">
          <span className="tilt-pop grid size-13 shrink-0 place-items-center rounded-full bg-saffron text-ink shadow-[0_6px_16px_-6px_rgba(217,155,43,0.9)]"><Play size={22} fill="currentColor" /></span>
          <span className="min-w-0 flex-1"><strong className="block font-serif text-xl">Continuer</strong>{nextLessonTitle && <MixedText className="mt-1 block truncate text-sm text-on-primary/75">{nextLessonTitle}</MixedText>}</span>
          <ArrowRight aria-hidden />
        </Link>
      </TiltCard>

      {lastRead && (
        <Link href={`/coran/${lastRead.surah}#v${lastRead.verse}`} className="glass mt-4 flex min-h-20 items-center gap-4 rounded-[1.35rem] px-5 transition hover:-translate-y-0.5 animate-rise" style={{ ["--delay" as string]: "180ms" }}>
          <span className="grid size-11 shrink-0 place-items-center rounded-full bg-mastery/15 text-mastery"><BookOpen size={21} aria-hidden /></span>
          <span className="min-w-0 flex-1"><strong className="block font-serif text-lg">Reprendre la lecture</strong><span className="mt-1 block text-sm text-muted">{surahs[lastRead.surah - 1]?.name ?? `Sourate ${lastRead.surah}`} · verset {lastRead.verse}</span></span>
          <ArrowRight aria-hidden />
        </Link>
      )}

      {hydrated && Object.keys(learning.mastery).length > 0 && (
        <Link href="/entrainement" className="glass mt-4 flex min-h-20 items-center gap-4 rounded-[1.35rem] px-5 transition hover:-translate-y-0.5 animate-rise" style={{ ["--delay" as string]: "200ms" }}>
          <span className="grid size-11 shrink-0 place-items-center rounded-full bg-mastery/15 text-mastery"><Dumbbell size={21} /></span>
          <span className="min-w-0 flex-1"><strong className="block font-serif text-lg">Entraînement</strong><span className="mt-1 block text-sm text-muted">Renforcez vos lettres les plus fragiles</span></span>
          <ArrowRight aria-hidden />
        </Link>
      )}

      {hydrated && <WeekSummary />}
      <QuranGoalsSummary surahs={surahs} />

      <section aria-labelledby="explore-title" className="mt-9">
        <div className="flex items-center justify-between">
          <h2 id="explore-title" className="font-serif text-xl font-bold">Que voulez-vous faire ?</h2>
          <InfoTip label="Par où commencer ?">Commencez par le <strong>Parcours</strong> : il apprend les lettres dans l’ordre. L’écriture, le Coran et les révisions s’ajoutent à votre rythme, et tout compte pour votre série.</InfoTip>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3">
          {features.map((feature, index) => (
            <TiltCard key={feature.title} className="rounded-[1.4rem] animate-rise" style={{ ["--delay" as string]: `${240 + index * 70}ms` }}>
              <Link href={feature.href} className={`glass flex h-full min-h-44 flex-col rounded-[1.4rem] bg-gradient-to-br ${feature.tone} to-transparent p-3.5`}>
                <Illustration name={feature.illustration} size={72} float={false} className="tilt-pop" />
                <strong className="mt-3 block font-serif text-lg leading-tight">{feature.title}</strong>
                <span className="mt-1 block text-xs leading-4 text-muted">{feature.text}</span>
              </Link>
            </TiltCard>
          ))}
        </div>
      </section>

      <section className="mt-9 animate-rise" style={{ ["--delay" as string]: "520ms" }}>
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-xl font-bold">Ma progression</h2>
          <InfoTip label="Maîtrise globale">La moyenne de vos réussites sur chaque lettre travaillée. Elle monte quand vous réussissez, et baisse un peu quand une lettre vous résiste : l’entraînement la fera remonter.</InfoTip>
        </div>
        <div className="glass mt-4 flex items-center gap-5 rounded-[1.4rem] p-4">
          <div className="progress-ring grid size-24 shrink-0 place-items-center rounded-full shadow-[0_10px_24px_-12px_rgba(35,143,131,0.8)]" style={{ ["--progress" as string]: `${mastery}%` }}><div className="grid size-[4.7rem] place-items-center rounded-full bg-surface font-serif text-lg font-bold">{mastery}%</div></div>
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
    <section aria-label="Activité du jour" className="mt-6 grid grid-cols-2 gap-3 animate-rise" style={{ ["--delay" as string]: "110ms" }}>
      <div className="glass relative rounded-[1.35rem] p-4">
        <InfoTip label="La série" className="absolute right-1.5 top-1.5">Chaque jour où vous gagnez de l’XP prolonge votre série. Un <strong>gel</strong>, gagné tous les 200 XP (2 au plus), la protège si vous manquez un jour.</InfoTip>
        <div className="flex items-center gap-2"><Flame size={22} className={streak.activeToday ? "animate-flicker text-saffron" : streak.days > 0 ? "text-saffron" : "text-muted"} fill={streak.activeToday ? "currentColor" : "none"} aria-hidden /><strong className="font-serif text-2xl">{streak.days}</strong></div>
        <p className="mt-1 text-sm font-semibold">{streak.days > 1 ? "jours de série" : "jour de série"}</p>
        <p className="mt-1 text-xs leading-4 text-muted">{streak.activeToday ? "Série validée aujourd’hui" : streak.days > 0 ? "Pratiquez aujourd’hui pour la garder" : "Pratiquez pour lancer une série"}</p>
        {streak.freezes > 0 && <p className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-ink/80"><Snowflake size={14} aria-hidden />{streak.freezes} gel{streak.freezes > 1 ? "s" : ""} de série</p>}
      </div>
      <div className="glass relative flex items-center gap-3 rounded-[1.35rem] p-4">
        <InfoTip label="Objectif du jour" className="absolute right-1.5 top-1.5">L’XP à gagner chaque jour : 10 XP par bonne réponse. Changez l’objectif dans votre profil.</InfoTip>
        <div role="progressbar" aria-label="Objectif du jour" aria-valuemin={0} aria-valuemax={goal} aria-valuenow={Math.min(todayXp, goal)} className="progress-ring grid size-14 shrink-0 place-items-center rounded-full" style={{ ["--progress" as string]: `${percent}%` }}><div className="grid size-11 place-items-center rounded-full bg-surface text-xs font-bold">{percent}%</div></div>
        <div className="min-w-0"><strong className="block text-sm">{reached ? "Objectif atteint !" : "Objectif du jour"}</strong><p className="mt-1 text-xs text-muted">{todayXp} / {goal} XP</p></div>
      </div>
    </section>
  );
}

function NextReview() {
  const cards = useLearningStore((state) => state.learning.srsCards);
  const [now] = useState(() => new Date());
  const { due, nextDue } = summarizeReviews(Object.values(cards), now);
  const dueVerses = summarizeReviews(Object.values(cards).filter((card) => card.contentType === "verse"), now).due;
  const title = due > 0 ? `${due} carte${due > 1 ? "s" : ""} à réviser` : nextDue ? `Prochaine carte ${formatUntil(nextDue, now)}` : "Aucune carte pour l’instant";
  const detail = due > 0 ? (dueVerses > 0 ? `Dont ${dueVerses} verset${dueVerses > 1 ? "s" : ""} du Coran. Quelques minutes suffiront.` : "Quelques minutes suffiront.") : nextDue ? "Vous êtes à jour." : "Vos erreurs reviendront ici au bon moment.";
  const content = <><span className="grid size-12 shrink-0 place-items-center rounded-full bg-surface"><Clock3 size={22} /></span><div className="min-w-0 flex-1"><strong>{title}</strong><p className="mt-1 text-sm text-muted">{detail}</p></div>{due > 0 && <ArrowRight aria-hidden />}</>;

  return (
    <section className="mt-9">
      <h2 className="font-serif text-xl font-bold">Prochaine révision</h2>
      {due > 0 ? <Link href="/revisions" className="glass mt-4 flex items-center gap-4 rounded-[1.35rem] p-4">{content}</Link> : <div className="glass mt-4 flex items-center gap-4 rounded-[1.35rem] p-4">{content}</div>}
    </section>
  );
}

// This week (from Monday): time spent studying and Quran verses heard to the end or written.
function WeekSummary() {
  const seconds = useLearningStore((state) => state.learning.study.seconds);
  const reading = useLearningStore((state) => state.learning.quran.reading);
  const [now] = useState(() => new Date());
  const week = weekStudy(seconds, now);
  const monday = addDays(dayKey(now), -((now.getDay() + 6) % 7));
  const verses = Object.entries(reading.days).reduce((sum, [day, count]) => (day >= monday ? sum + count : sum), 0);
  return (
    <section aria-label="Cette semaine" className="mt-4 grid grid-cols-2 gap-3 animate-rise" style={{ ["--delay" as string]: "220ms" }}>
      <div className="glass relative rounded-[1.35rem] p-4">
        <InfoTip label="Temps d’étude" className="absolute right-1.5 top-1.5">Le temps passé dans les leçons, les révisions, l’écriture et le lecteur du Coran depuis lundi, quand l’appli est ouverte et que vous l’utilisez.</InfoTip>
        <Hourglass size={20} className="text-mastery" aria-hidden />
        <strong className="mt-1 block font-serif text-2xl">{formatStudyTime(week.seconds)}</strong>
        <p className="mt-1 text-xs leading-4 text-muted">d’étude cette semaine{week.days > 0 ? ` · ${week.days} jour${week.days > 1 ? "s" : ""}` : ""}</p>
      </div>
      <Link href="/coran" className="glass relative block rounded-[1.35rem] p-4">
        <BookOpen size={20} className="text-mastery" aria-hidden />
        <strong className="mt-1 block font-serif text-2xl">{verses}</strong>
        <p className="mt-1 text-xs leading-4 text-muted">verset{verses > 1 ? "s" : ""} du Coran écouté{verses > 1 ? "s" : ""} ou écrit{verses > 1 ? "s" : ""} cette semaine</p>
      </Link>
    </section>
  );
}
