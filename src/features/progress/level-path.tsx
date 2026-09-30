import Link from "next/link";
import { Check, ChevronRight, Crown, LockKeyhole } from "lucide-react";
import type { ElementType } from "react";
import type { Level } from "@/features/curriculum/schema";
import type { LessonProgress } from "@/features/storage/types";
import { MixedText } from "@/components/arabic/mixed-text";
import { FORWARD } from "@/components/navigation/page-transition";

type LevelPathProps = {
  levels: Level[];
  unlockedIds: string[];
  progress: Record<string, LessonProgress>;
  passedIds?: string[];
};

function levelProgress(level: Level, progress: Record<string, LessonProgress>) {
  const lessons = level.unites.flatMap((unit) => unit.lecons);
  const complete = lessons.filter((lesson) => progress[lesson.id]?.completed).length;
  return { complete, total: lessons.length, ratio: lessons.length ? complete / lessons.length : 0 };
}

export function LevelTitle({ title, className, as }: { title: string; className?: string; as?: ElementType }) {
  return <MixedText as={as} className={className}>{title}</MixedText>;
}

export function LevelPath({ levels, unlockedIds, progress, passedIds = [] }: LevelPathProps) {
  const unlocked = new Set(unlockedIds);
  const passed = new Set(passedIds);
  // The level to work on now: the first unlocked one whose crown is not earned yet.
  const currentId = levels.find((level) => unlocked.has(level.id) && !passed.has(level.id))?.id;
  return (
    <ol className="relative mt-7 space-y-4 before:absolute before:bottom-8 before:left-[1.4rem] before:top-8 before:w-px before:bg-line">
      {levels.map((level) => {
        const isUnlocked = unlocked.has(level.id);
        const stats = levelProgress(level, progress);
        const crowned = passed.has(level.id);
        const lessonsDone = stats.total > 0 && stats.complete === stats.total;
        const isCurrent = level.id === currentId;
        const content = (
          <>
            <span className={`relative z-10 grid size-11 shrink-0 place-items-center rounded-full border-4 border-paper ${crowned ? "bg-saffron text-ink" : lessonsDone ? "bg-mastery text-white" : isUnlocked ? "bg-primary text-on-primary" : "bg-locked text-muted"}`}>
              {crowned ? <Crown size={19} fill="currentColor" aria-hidden /> : lessonsDone ? <Check size={20} aria-hidden /> : isUnlocked ? level.niveau : <LockKeyhole size={17} aria-hidden />}
            </span>
            <span className="min-w-0 flex-1 py-0.5">
              <span className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-2"><span className="font-serif text-[1.05rem] font-bold text-ink">Niveau {level.niveau}</span>{isCurrent && <span className="rounded-full bg-saffron/20 px-2 py-0.5 text-[0.7rem] font-bold text-saffron">En cours</span>}{crowned && <span className="sr-only">, couronne obtenue</span>}</span>
                {isUnlocked && <ChevronRight size={19} aria-hidden className="shrink-0" />}
              </span>
              <LevelTitle title={level.titre} className="mt-1 block text-sm leading-5 text-muted" />
              <span className="mt-3 block h-1.5 overflow-hidden rounded-full bg-line/70">
                <span className="block h-full rounded-full bg-mastery" style={{ width: `${stats.ratio * 100}%` }} />
              </span>
              <span className="mt-1.5 block text-xs text-muted">{stats.complete}/{stats.total} leçons</span>
            </span>
          </>
        );
        const className = `relative flex min-h-28 items-start gap-4 rounded-[1.35rem] border bg-surface p-4 text-left shadow-[0_5px_18px_rgba(8,46,74,0.05)] ${isCurrent ? "border-ink" : "border-line"}`;
        return (
          <li key={level.id}>
            {isUnlocked ? (
              <Link href={`/parcours/${level.id}`} transitionTypes={FORWARD} prefetch={false} className={className} aria-label={`Niveau ${level.niveau} ${level.titre}`}>{content}</Link>
            ) : (
              <a role="link" aria-disabled="true" className={`${className} cursor-not-allowed opacity-70`} aria-label={`Niveau ${level.niveau} ${level.titre}`}>{content}</a>
            )}
          </li>
        );
      })}
    </ol>
  );
}
