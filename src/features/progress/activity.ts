import type { ActivityState, DailyGoal, LearningState } from "@/features/storage/types";

export const DAILY_GOALS: readonly DailyGoal[] = [10, 20, 30];
export const DEFAULT_DAILY_GOAL: DailyGoal = 20;
export const MAX_FREEZES = 2;
export const XP_PER_FREEZE = 200;
export const REVIEW_XP = 5;
export const DAY_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function emptyActivity(): ActivityState {
  return { days: {}, frozenDays: [], freezes: 0 };
}

// Local calendar day, so a streak follows the learner's own midnight rather than UTC.
export function dayKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

export function addDays(key: string, amount: number): string {
  const [year, month, day] = key.split("-").map(Number);
  return dayKey(new Date(year, month - 1, day + amount));
}

function lastCoveredDayBefore(activity: ActivityState, today: string): string | null {
  let last: string | null = null;
  for (const key of [...Object.keys(activity.days), ...activity.frozenDays]) {
    if (key < today && (last === null || key > last)) last = key;
  }
  return last;
}

// Spends freezes on the days missed since the last covered day, but only when there are
// enough of them to bridge the whole gap; otherwise the streak is broken and freezes are kept.
export function resolveFreezes(activity: ActivityState, today: string): ActivityState {
  const last = lastCoveredDayBefore(activity, today);
  if (last === null) return activity;
  const missed: string[] = [];
  for (let cursor = addDays(last, 1); cursor < today; cursor = addDays(cursor, 1)) missed.push(cursor);
  if (missed.length === 0 || missed.length > activity.freezes) return activity;
  return { ...activity, frozenDays: [...activity.frozenDays, ...missed], freezes: activity.freezes - missed.length };
}

export type StreakStatus = { days: number; activeToday: boolean; freezes: number };

// Counts active days in the current run. Frozen days keep the run alive without adding to it,
// and a run that ended yesterday still counts until today is over.
export function getStreak(activity: ActivityState, now: Date): StreakStatus {
  const today = dayKey(now);
  const resolved = resolveFreezes(activity, today);
  const frozen = new Set(resolved.frozenDays);
  const activeToday = resolved.days[today] !== undefined;
  let days = 0;
  for (let cursor = activeToday ? today : addDays(today, -1); resolved.days[cursor] !== undefined || frozen.has(cursor); cursor = addDays(cursor, -1)) {
    if (resolved.days[cursor] !== undefined) days += 1;
  }
  return { days, activeToday, freezes: resolved.freezes };
}

export function getTodayXp(activity: ActivityState, now: Date): number {
  return activity.days[dayKey(now)] ?? 0;
}

// Marks today as active, adds the XP to the day and the total, and grants a streak freeze
// for every XP_PER_FREEZE total XP crossed (never holding more than MAX_FREEZES).
export function recordActivity(state: LearningState, xp: number, now: Date): LearningState {
  const gained = Math.max(0, Math.round(xp));
  const today = dayKey(now);
  const activity = resolveFreezes(state.activity, today);
  const before = state.gamification.xp;
  const after = before + gained;
  const earned = Math.floor(after / XP_PER_FREEZE) - Math.floor(before / XP_PER_FREEZE);
  return {
    ...state,
    gamification: { ...state.gamification, xp: after },
    activity: {
      ...activity,
      days: { ...activity.days, [today]: (activity.days[today] ?? 0) + gained },
      freezes: Math.min(MAX_FREEZES, activity.freezes + earned),
    },
  };
}

// Longest run of active days ever reached; frozen days bridge a run without adding to it,
// so a streak badge stays earned after the streak itself breaks.
export function getLongestStreak(activity: ActivityState): number {
  const frozen = new Set(activity.frozenDays);
  const keys = [...new Set([...Object.keys(activity.days), ...frozen])].sort();
  let longest = 0;
  let run = 0;
  let previous: string | null = null;
  for (const key of keys) {
    if (previous === null || addDays(previous, 1) !== key) run = 0;
    if (activity.days[key] !== undefined) run += 1;
    longest = Math.max(longest, run);
    previous = key;
  }
  return longest;
}
