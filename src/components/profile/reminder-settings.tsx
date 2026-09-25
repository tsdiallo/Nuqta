"use client";

import { useState } from "react";
import { BellRing, CalendarPlus } from "lucide-react";
import { disableBackgroundReminder, downloadReminderCalendar, enableBackgroundReminder, REMINDER_TIME_PATTERN, type BackgroundReminderResult, type ReminderSettings as Settings } from "@/features/reminders/reminder";

const MESSAGES: Record<BackgroundReminderResult, string> = {
  scheduled: "Notifications activées. Le navigateur choisit le moment exact : peu après l’heure choisie, si vous n’avez pas encore pratiqué.",
  denied: "Notifications refusées. Ajoutez plutôt le rappel à votre calendrier.",
  unsupported: "Ce navigateur ne permet pas les rappels en arrière-plan. Ajoutez le rappel à votre calendrier : il fonctionne partout, iPhone compris.",
};

export function ReminderSettings({ reminder, onChange, enableBackground = enableBackgroundReminder, disableBackground = disableBackgroundReminder, downloadCalendar = downloadReminderCalendar }: {
  reminder: Settings;
  onChange(reminder: Settings): void;
  enableBackground?: () => Promise<BackgroundReminderResult>;
  disableBackground?: () => Promise<void>;
  downloadCalendar?: (time: string) => void;
}) {
  const [message, setMessage] = useState<string | null>(null);

  async function toggle(enabled: boolean) {
    onChange({ ...reminder, enabled });
    if (enabled) setMessage(MESSAGES[await enableBackground()]);
    else {
      setMessage(null);
      await disableBackground();
    }
  }

  return (
    <fieldset className="mt-5 rounded-2xl border border-line bg-surface p-4">
      <legend className="px-1 text-sm font-semibold">Rappel quotidien</legend>
      <label className="mt-1 flex min-h-12 items-center justify-between gap-3">
        <span className="flex items-center gap-2 text-sm"><BellRing size={18} aria-hidden />Me rappeler de pratiquer</span>
        <input type="checkbox" role="switch" checked={reminder.enabled} onChange={(event) => void toggle(event.target.checked)} className="size-6 accent-[var(--mastery)]" />
      </label>
      <label className="mt-2 flex min-h-12 items-center justify-between gap-3 text-sm">
        Heure du rappel
        <input type="time" value={reminder.time} onChange={(event) => { if (REMINDER_TIME_PATTERN.test(event.target.value)) onChange({ ...reminder, time: event.target.value }); }} className="min-h-11 rounded-xl border border-line bg-paper px-3" />
      </label>
      {message && <p aria-live="polite" className="mt-2 rounded-xl bg-paper p-3 text-xs leading-5 text-ink/80">{message}</p>}
      <button type="button" onClick={() => downloadCalendar(reminder.time)} className="mt-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-line font-semibold"><CalendarPlus size={18} aria-hidden />Ajouter au calendrier</button>
      <p className="mt-2 text-xs leading-5 text-muted">Le calendrier vous alerte chaque jour à {reminder.time}, même application fermée.</p>
    </fieldset>
  );
}
