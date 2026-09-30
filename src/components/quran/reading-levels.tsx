"use client";

import Link from "next/link";
import { Check } from "lucide-react";
import { useLearningStore } from "@/stores/use-learning-store";
import { READING_LEVELS, readingStages } from "@/features/quran/reading-levels";
import { FORWARD } from "@/components/navigation/page-transition";

type SurahName = { n: number; name: string; ar: string; verses: number };

// « Lire des versets » and « Lire le Coran »: surah after surah, each validated at 80 %.
export function ReadingLevels({ surahs }: { surahs: readonly SurahName[] }) {
  const practice = useLearningStore((state) => state.learning.quran.practice);
  return (
    <div className="mt-10">
      <h2 className="font-serif text-2xl font-bold">Après l’alphabet : le Coran</h2>
      <p className="mt-1 text-sm leading-6 text-muted">Conseillé une fois les lettres et les voyelles acquises. Chaque sourate se valide avec 80 % aux exercices ; les versets manqués rejoignent vos révisions.</p>
      {READING_LEVELS.map((level) => {
        const stages = readingStages(level.surahs, practice);
        const passed = stages.filter((stage) => stage.passed).length;
        return (
          <section key={level.id} aria-label={level.title} className="glass mt-4 rounded-[1.6rem] p-4">
            <div className="flex items-baseline justify-between gap-2">
              <h3 className="font-serif text-xl font-bold">{level.title}</h3>
              <span className="shrink-0 text-sm font-semibold text-muted">{passed} / {stages.length}</span>
            </div>
            <p className="mt-1 text-sm leading-5 text-muted">{level.text}</p>
            <ol aria-label={`Sourates : ${level.title}`} className="mt-3">
              {stages.map((stage) => {
                const surah = surahs[stage.surah - 1];
                return (
                  <li key={stage.surah}>
                    <Link href={`/coran/${stage.surah}/exercices`} transitionTypes={FORWARD} className="flex min-h-14 items-center gap-3 border-b border-line py-2 last:border-0">
                      <span className={`grid size-9 shrink-0 place-items-center rounded-full text-xs font-bold ${stage.passed ? "bg-mastery text-white" : "bg-surface"}`}>{stage.passed ? <Check size={17} aria-label="validée" /> : stage.surah}</span>
                      <span className="min-w-0 flex-1"><strong className="block truncate">{surah?.name}</strong><span className="block text-xs text-muted">{stage.sessions > 0 ? `Meilleur score ${Math.round(stage.best * 100)} %` : `${surah?.verses} versets`}</span></span>
                      <span dir="rtl" lang="ar" className="font-arabic text-lg">{surah?.ar}</span>
                    </Link>
                  </li>
                );
              })}
            </ol>
          </section>
        );
      })}
    </div>
  );
}
