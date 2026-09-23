import Link from "next/link";
import { Check, ChevronRight, LockKeyhole } from "lucide-react";
import type { ElementType } from "react";
import type { Level } from "@/features/curriculum/schema";
import type { LessonProgress } from "@/features/storage/types";
import { MixedText } from "@/components/arabic/mixed-text";

type LevelPathProps = {
  levels: Level[];
  unlockedIds: string[];
  progress: Record<string, LessonProgress>;
};

function levelProgress(level: Level, progress: Record<string, LessonProgress>) {
  const lessons = level.unites.flatMap((unit) => unit.lecons);
  const complete = lessons.filter((lesson) => progress[lesson.id]?.completed).length;
  return { complete, total: lessons.length, ratio: lessons.length ? complete / lessons.length : 0 };
}

export function LevelTitle({ title, className, as }: { title: string; className?: string; as?: ElementType }) {
  return <MixedText as={as} className={className}>{title}</MixedText>;
}

export function LevelPath({ levels, unlockedIds, progress }: LevelPathProps) {
  const unlocked = new Set(unlockedIds);
  return (
    <ol className="relative mt-7 space-y-4 before:absolute before:bottom-8 before:left-[1.4rem] before:top-8 before:w-px before:bg-line">
      {levels.map((level) => {
        const isUnlocked = unlocked.has(level.id);
        const stats = levelProgress(level, progress);
        const mastered = stats.total > 0 && stats.complete === stats.total;
        const content = (
          <>
            <span className={`relative z-10 grid size-11 shrink-0 place-items-center rounded-full border-4 border-paper ${mastered ? "bg-mastery text-white" : isUnlocked ? "bg-saffron text-white" : "bg-[#E4E5E3] text-muted"}`}>
              {mastered ? <Check size={20} aria-hidden /> : isUnlocked ? level.niveau : <LockKeyhole size={17} aria-hidden />}
            </span>
            <span className="min-w-0 flex-1 py-0.5">
              <span className="flex items-center justify-between gap-3">
                <span className="font-serif text-[1.05rem] font-bold text-ink">Niveau {level.niveau}</span>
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
        const className = "relative flex min-h-28 items-start gap-4 rounded-[1.35rem] border border-line bg-surface p-4 text-left shadow-[0_5px_18px_rgba(8,46,74,0.05)]";
        return (
          <li key={level.id}>
            {isUnlocked ? (
              <Link href={`/parcours/${level.id}`} prefetch={false} className={className} aria-label={`Niveau ${level.niveau} ${level.titre}`}>{content}</Link>
            ) : (
              <a role="link" aria-disabled="true" className={`${className} cursor-not-allowed opacity-70`} aria-label={`Niveau ${level.niveau} ${level.titre}`}>{content}</a>
            )}
          </li>
        );
      })}
    </ol>
  );
}
