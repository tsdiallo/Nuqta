import { addDays, dayKey } from "@/features/progress/activity";
import type { QuranGoal, QuranReading, QuranState } from "@/features/storage/types";

type SurahInfo = { n: number; name: string; verses: number };

// Days of reading history kept for the daily goal and its streak.
const KEPT_DAYS = 120;

export const JUZ_AMMA = { first: 78, last: 114 } as const;

export const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

// A verse heard to the end or written from memory: counted once overall, and once per day.
export function recordReading(reading: QuranReading, key: string, now: Date): QuranReading {
  const day = dayKey(now);
  const today = reading.today.day === day ? reading.today : { day, verses: [] };
  if (today.verses.includes(key)) return reading.today === today ? reading : { ...reading, today };
  const oldest = addDays(day, -KEPT_DAYS);
  const days = Object.fromEntries(Object.entries({ ...reading.days, [day]: (reading.days[day] ?? 0) + 1 }).filter(([key]) => key > oldest));
  return {
    verses: reading.verses.includes(key) ? reading.verses : [...reading.verses, key],
    days,
    today: { day, verses: [...today.verses, key] },
  };
}

export const versesOn = (reading: QuranReading, day: string) => reading.days[day] ?? 0;

// Days in a row, up to today (or yesterday while today is not reached yet), with the daily goal met.
export function goalStreak(reading: QuranReading, perDay: number, now: Date): number {
  let cursor = dayKey(now);
  if (versesOn(reading, cursor) < perDay) cursor = addDays(cursor, -1);
  let streak = 0;
  while (versesOn(reading, cursor) >= perDay) { streak += 1; cursor = addDays(cursor, -1); }
  return streak;
}

export function daysBetween(from: string, to: string): number {
  const toTime = (key: string) => { const [year, month, day] = key.split("-").map(Number); return Date.UTC(year, month - 1, day); };
  return Math.round((toTime(to) - toTime(from)) / 86_400_000);
}

export function dailyGoal(verses: number): QuranGoal {
  return { id: newId(), kind: "daily", verses };
}

export function spanGoal(first: number, last: number, days: number, now: Date): QuranGoal {
  const start = dayKey(now);
  return { id: newId(), kind: "span", first, last, start, end: addDays(start, days - 1) };
}

// Verses of the goal's surahs heard or written (in any order), out of all their verses.
export function spanProgress(goal: Extract<QuranGoal, { kind: "span" }>, quran: Pick<QuranState, "reading" | "written">, surahs: readonly SurahInfo[]) {
  const covered = new Set([...quran.reading.verses, ...quran.written]);
  let done = 0;
  let total = 0;
  for (let n = goal.first; n <= goal.last; n += 1) {
    const count = surahs[n - 1]?.verses ?? 0;
    total += count;
    for (let verse = 1; verse <= count; verse += 1) if (covered.has(`${n}:${verse}`)) done += 1;
  }
  return { done, total };
}

export function goalTitle(goal: QuranGoal, surahs: readonly SurahInfo[]): string {
  if (goal.kind === "daily") return `${goal.verses} verset${goal.verses > 1 ? "s" : ""} par jour`;
  if (goal.first === JUZ_AMMA.first && goal.last === JUZ_AMMA.last) return "Juz ʿAmma";
  const name = (n: number) => surahs[n - 1]?.name ?? `Sourate ${n}`;
  return goal.first === goal.last ? name(goal.first) : `${name(goal.first)} à ${name(goal.last)}`;
}

const formatDay = (key: string) => {
  const [year, month, day] = key.split("-").map(Number);
  return new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long" }).format(new Date(year, month - 1, day));
};

export type GoalStatus = { title: string; done: number; total: number; complete: boolean; detail: string };

// Where a goal stands, with a gentle hint (streak or pace) and no penalty for being late.
export function goalStatus(goal: QuranGoal, quran: Pick<QuranState, "reading" | "written">, surahs: readonly SurahInfo[], now: Date): GoalStatus {
  const title = goalTitle(goal, surahs);
  if (goal.kind === "daily") {
    const today = versesOn(quran.reading, dayKey(now));
    const streak = goalStreak(quran.reading, goal.verses, now);
    const complete = today >= goal.verses;
    const detail = streak > 1 ? `${streak} jours d’affilée` : complete ? "Fait pour aujourd’hui" : "Écoutez un verset jusqu’au bout ou écrivez-le de mémoire.";
    return { title, done: Math.min(today, goal.verses), total: goal.verses, complete, detail };
  }
  const { done, total } = spanProgress(goal, quran, surahs);
  const complete = total > 0 && done >= total;
  const daysLeft = daysBetween(dayKey(now), goal.end) + 1;
  const remaining = total - done;
  const detail = complete
    ? "Objectif atteint"
    : daysLeft <= 0
      ? `Échéance du ${formatDay(goal.end)} passée · ${remaining} versets restants, à votre rythme`
      : `≈ ${Math.ceil(remaining / daysLeft)} verset${Math.ceil(remaining / daysLeft) > 1 ? "s" : ""} par jour d’ici le ${formatDay(goal.end)}`;
  return { title, done, total, complete, detail };
}
