"use client";

import type { DailyGoal } from "@/features/storage/types";
import { DAILY_GOALS } from "@/features/progress/activity";

const LABELS: Record<DailyGoal, string> = { 10: "Détendu", 20: "Régulier", 30: "Intense" };

export function DailyGoalPicker({ goal, onChange }: { goal: DailyGoal; onChange(goal: DailyGoal): void }) {
  return (
    <fieldset className="mt-5 rounded-2xl border border-line bg-surface p-4">
      <legend className="px-1 text-sm font-semibold">Objectif du jour</legend>
      <div className="mt-2 grid grid-cols-3 gap-2">
        {DAILY_GOALS.map((value) => (
          <label key={value} className={`flex min-h-16 cursor-pointer flex-col items-center justify-center rounded-xl border text-center has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ink ${goal === value ? "border-ink bg-paper" : "border-line"}`}>
            <input type="radio" name="daily-goal" value={value} checked={goal === value} onChange={() => onChange(value)} className="sr-only" />
            <span className="text-sm font-semibold">{LABELS[value]}</span>
            <span className="text-xs text-muted">{value} XP / jour</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
