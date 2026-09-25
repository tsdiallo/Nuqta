import { dayKey } from "@/features/progress/activity";
import type { LearningState } from "@/features/storage/types";

export type ReminderSettings = { enabled: boolean; time: string };

export const DEFAULT_REMINDER: ReminderSettings = { enabled: false, time: "19:00" };
export const REMINDER_TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;
export const REMINDER_SYNC_TAG = "nuqta-daily-reminder";

function minutesOf(time: string): number {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

// Remind only once the chosen time has passed and only if nothing was practiced today.
// public/sw-v2.js mirrors this rule for background notifications.
export function shouldRemind(state: LearningState, now: Date): boolean {
  const { enabled, time } = state.preferences.reminder;
  if (!enabled || !REMINDER_TIME_PATTERN.test(time)) return false;
  if (state.activity.days[dayKey(now)] !== undefined) return false;
  return now.getHours() * 60 + now.getMinutes() >= minutesOf(time);
}

const pad = (value: number) => String(value).padStart(2, "0");
const utcStamp = (date: Date) => `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}T${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}${pad(date.getUTCSeconds())}Z`;

// A daily recurring calendar event in the learner's local time (floating time), with an alert.
// Calendars work everywhere, including iOS where a web app cannot schedule notifications.
export function buildReminderCalendar(time: string, now: Date): string {
  if (!REMINDER_TIME_PATTERN.test(time)) throw new Error(`Invalid reminder time: ${time}`);
  const [hours, minutes] = time.split(":");
  const start = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}T${hours}${minutes}00`;
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Nuqta//Rappel quotidien//FR",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    "UID:nuqta-daily-reminder@nuqta.app",
    `DTSTAMP:${utcStamp(now)}`,
    `DTSTART:${start}`,
    "DURATION:PT10M",
    "RRULE:FREQ=DAILY",
    "SUMMARY:Nuqta · 5 minutes d’arabe",
    "DESCRIPTION:Une courte session pour garder votre série de jours.",
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    "DESCRIPTION:Nuqta · 5 minutes d’arabe",
    "TRIGGER:PT0M",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}

export function downloadReminderCalendar(time: string) {
  const blob = new Blob([buildReminderCalendar(time, new Date())], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = "nuqta-rappel-quotidien.ics";
  anchor.click();
  URL.revokeObjectURL(url);
}

export type BackgroundReminderResult = "scheduled" | "denied" | "unsupported";

type PeriodicSyncRegistration = ServiceWorkerRegistration & { periodicSync?: { register(tag: string, options: { minInterval: number }): Promise<void>; unregister(tag: string): Promise<void> } };

// Background notifications need Notification permission and Periodic Background Sync
// (Chromium, installed app). The browser picks the exact moment, so the timing is approximate.
export async function enableBackgroundReminder(): Promise<BackgroundReminderResult> {
  if (typeof window === "undefined" || !("Notification" in window) || !("serviceWorker" in navigator)) return "unsupported";
  const permission = Notification.permission === "granted" ? "granted" : await Notification.requestPermission();
  if (permission !== "granted") return "denied";
  const registration = await navigator.serviceWorker.getRegistration() as PeriodicSyncRegistration | undefined;
  if (!registration?.periodicSync) return "unsupported";
  try {
    await registration.periodicSync.register(REMINDER_SYNC_TAG, { minInterval: 60 * 60 * 1000 });
    return "scheduled";
  } catch {
    return "unsupported";
  }
}

export async function disableBackgroundReminder() {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;
  const registration = await navigator.serviceWorker.getRegistration() as PeriodicSyncRegistration | undefined;
  await registration?.periodicSync?.unregister(REMINDER_SYNC_TAG).catch(() => undefined);
}
