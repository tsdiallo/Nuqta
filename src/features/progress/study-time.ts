import { addDays, dayKey } from "./activity";

// Pages where time counts as study: lessons, the Quran reader, reviews, practice and writing.
export const STUDY_PATH = /^\/(lecon|coran\/\d|revisions|entrainement|ecriture|test)/;
// Without a touch, a key or a scroll for this long, the learner is taken to be away.
export const IDLE_AFTER_MS = 3 * 60_000;
const KEPT_DAYS = 60;

export function recordStudy(seconds: Record<string, number>, added: number, now: Date): Record<string, number> {
  const today = dayKey(now);
  const oldest = addDays(today, -KEPT_DAYS);
  const next = { ...seconds, [today]: Math.min(86_400, (seconds[today] ?? 0) + Math.round(added)) };
  return Object.fromEntries(Object.entries(next).filter(([key]) => key > oldest));
}

// Seconds since Monday (local week), and the number of days studied.
export function weekStudy(seconds: Record<string, number>, now: Date): { seconds: number; days: number } {
  const monday = addDays(dayKey(now), -((now.getDay() + 6) % 7));
  let total = 0;
  let days = 0;
  for (let key = monday; key <= dayKey(now); key = addDays(key, 1)) {
    const value = seconds[key] ?? 0;
    total += value;
    if (value >= 60) days += 1;
  }
  return { seconds: total, days };
}

export function formatStudyTime(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} min`;
  return `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, "0")}`;
}
