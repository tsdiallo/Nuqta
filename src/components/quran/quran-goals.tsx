"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, Target, X } from "lucide-react";
import { useLearningStore } from "@/stores/use-learning-store";
import { dailyGoal, goalStatus, goalTitle, JUZ_AMMA, spanGoal, type GoalStatus } from "@/features/quran/goals";
import type { QuranGoal } from "@/features/storage/types";

export type GoalSurah = { n: number; name: string; verses: number };

const PRESETS: readonly { label: string; make(now: Date): QuranGoal; matches(goal: QuranGoal): boolean }[] = [
  { label: "5 versets par jour", make: () => dailyGoal(5), matches: (goal) => goal.kind === "daily" },
  { label: "Al-Kahf en 30 jours", make: (now) => spanGoal(18, 18, 30, now), matches: (goal) => goal.kind === "span" && goal.first === 18 && goal.last === 18 },
  { label: "Juz ʿAmma en 3 mois", make: (now) => spanGoal(JUZ_AMMA.first, JUZ_AMMA.last, 90, now), matches: (goal) => goal.kind === "span" && goal.first === JUZ_AMMA.first && goal.last === JUZ_AMMA.last },
];

const DURATIONS = [7, 30, 90] as const;

function GoalBar({ status }: { status: GoalStatus }) {
  const ratio = status.total === 0 ? 0 : status.done / status.total;
  return (
    <>
      <span role="progressbar" aria-label={status.title} aria-valuemin={0} aria-valuemax={status.total} aria-valuenow={status.done} className="mt-2 block h-2 overflow-hidden rounded-full bg-line/70"><span className="animate-grow block h-full rounded-full bg-mastery transition-[width]" style={{ width: `${Math.round(ratio * 100)}%` }} /></span>
      <span className="mt-1 flex justify-between gap-2 text-xs text-muted"><span>{status.detail}</span><span className="shrink-0 font-semibold">{status.done}/{status.total}</span></span>
    </>
  );
}

// The learner's Quran goals, with presets and a « surah in N days » form.
export function QuranGoals({ surahs }: { surahs: readonly GoalSurah[] }) {
  const quran = useLearningStore((state) => state.learning.quran);
  const addGoal = useLearningStore((state) => state.addGoal);
  const removeGoal = useLearningStore((state) => state.removeGoal);
  const [surah, setSurah] = useState(36);
  const [days, setDays] = useState<(typeof DURATIONS)[number]>(30);
  const now = new Date();
  const presets = PRESETS.filter((preset) => !quran.goals.some(preset.matches));

  return (
    <div className="mt-4">
      <p className="text-sm leading-6 text-muted">Un verset compte quand vous l’écoutez jusqu’au bout ou l’écrivez de mémoire. Pas de pénalité : l’objectif s’adapte à votre rythme.</p>
      {quran.goals.length > 0 && (
        <ul aria-label="Mes objectifs" className="mt-3 grid gap-2">
          {quran.goals.map((goal) => {
            const status = goalStatus(goal, quran, surahs, now);
            return (
              <li key={goal.id} className="glass rounded-2xl p-4">
                <div className="flex items-center gap-2">
                  <span className={`grid size-8 shrink-0 place-items-center rounded-full ${status.complete ? "bg-mastery text-white" : "bg-surface text-mastery"}`}>{status.complete ? <Check size={16} aria-hidden /> : <Target size={16} aria-hidden />}</span>
                  <strong className="min-w-0 flex-1 font-serif">{status.title}</strong>
                  <button type="button" aria-label={`Retirer l’objectif ${status.title}`} onClick={() => void removeGoal(goal.id)} className="grid size-10 place-items-center rounded-full text-muted hover:bg-line/50"><X size={17} aria-hidden /></button>
                </div>
                <GoalBar status={status} />
                {goal.kind === "span" && !status.complete && <Link href={`/coran/${goal.first}`} className="mt-2 inline-flex min-h-10 items-center gap-1 text-sm font-semibold text-mastery">Ouvrir {surahs[goal.first - 1]?.name}<ArrowRight size={15} aria-hidden /></Link>}
              </li>
            );
          })}
        </ul>
      )}
      {presets.length > 0 && (
        <>
          <h3 className="mt-5 text-sm font-semibold">Suggestions</h3>
          <div className="mt-2 flex flex-wrap gap-2">
            {presets.map((preset) => <button key={preset.label} type="button" onClick={() => void addGoal(preset.make(new Date()))} className="btn-3d btn-soft min-h-11 rounded-xl px-3 text-sm font-semibold">+ {preset.label}</button>)}
          </div>
        </>
      )}
      <form className="glass mt-4 rounded-2xl p-4" onSubmit={(event) => { event.preventDefault(); void addGoal(spanGoal(surah, surah, days, new Date())); }}>
        <h3 className="text-sm font-semibold">Un objectif sur mesure</h3>
        <label htmlFor="goal-surah" className="mt-2 block text-xs text-muted">Sourate</label>
        <select id="goal-surah" value={surah} onChange={(event) => setSurah(Number(event.target.value))} className="mt-1 min-h-11 w-full rounded-xl border border-line bg-paper px-3 text-sm">
          {surahs.map((option) => <option key={option.n} value={option.n}>{option.n}. {option.name} ({option.verses} versets)</option>)}
        </select>
        <fieldset className="mt-2">
          <legend className="text-xs text-muted">En</legend>
          <div className="mt-1 flex gap-2">
            {DURATIONS.map((value) => <button key={value} type="button" aria-pressed={days === value} onClick={() => setDays(value)} className={`min-h-11 flex-1 rounded-xl border text-sm font-semibold ${days === value ? "border-transparent bg-primary text-on-primary" : "border-line bg-surface"}`}>{value === 90 ? "3 mois" : `${value} jours`}</button>)}
          </div>
        </fieldset>
        <button type="submit" className="btn-3d btn-primary mt-3 min-h-12 w-full rounded-xl font-semibold">Ajouter l’objectif</button>
      </form>
    </div>
  );
}

// A discreet summary for the home page: the first goals, nothing when there are none.
export function QuranGoalsSummary({ surahs }: { surahs: readonly GoalSurah[] }) {
  const hydrated = useLearningStore((state) => state.hydrated);
  const quran = useLearningStore((state) => state.learning.quran);
  if (!hydrated || quran.goals.length === 0) return null;
  const now = new Date();
  return (
    <section aria-label="Objectifs Coran" className="glass mt-4 rounded-2xl p-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-serif text-lg font-bold">Objectifs Coran</h2>
        <Link href="/coran?onglet=objectifs" className="text-sm font-semibold text-mastery">Voir</Link>
      </div>
      {quran.goals.slice(0, 2).map((goal) => <div key={goal.id} className="mt-3"><p className="text-sm font-semibold">{goalTitle(goal, surahs)}</p><GoalBar status={goalStatus(goal, quran, surahs, now)} /></div>)}
    </section>
  );
}
