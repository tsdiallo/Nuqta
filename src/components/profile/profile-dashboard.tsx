"use client";

import { HardDrive } from "lucide-react";
import { getOverallMastery, getWeakContentIds } from "@/features/progress/model";
import { downloadLearningExport } from "@/features/storage/export";
import { useLearningStore } from "@/stores/use-learning-store";
import { DataControls } from "./data-controls";
import { MasterySummary } from "./mastery-summary";
import { NameEditor } from "./name-editor";
import { FeedbackComposer } from "./feedback-composer";
import { DailyGoalPicker } from "./daily-goal-picker";
import { ReminderSettings } from "./reminder-settings";
import { ThemePicker } from "./theme-picker";
import { TvSettingPicker } from "./tv-setting";
import { PageIntro } from "@/components/ui/page-intro";
import { BadgeGrid } from "@/components/badges/badge-grid";
import { computeBadges } from "@/features/progress/badges";

export function ProfileDashboard() {
  const learning = useLearningStore((state) => state.learning);
  const storageMode = useLearningStore((state) => state.storageMode);
  const reset = useLearningStore((state) => state.reset);
  const setLearnerName = useLearningStore((state) => state.setLearnerName);
  const setPreference = useLearningStore((state) => state.setPreference);
  return <div><PageIntro eyebrow="Progression locale" title="Profil" description="Votre prénom, vos objectifs, l’apparence de l’application et vos badges. Tout reste sur cet appareil, sans compte." illustration="trophy" /><NameEditor firstName={learning.profile.firstName} onSave={setLearnerName} /><DailyGoalPicker goal={learning.preferences.dailyGoal} onChange={(goal) => void setPreference("dailyGoal", goal)} /><ReminderSettings reminder={learning.preferences.reminder} onChange={(reminder) => void setPreference("reminder", reminder)} /><ThemePicker theme={learning.preferences.theme} onChange={(theme) => void setPreference("theme", theme)} motion={learning.preferences.motion} onMotionChange={(motion) => void setPreference("motion", motion)} /><TvSettingPicker /><MasterySummary mastery={getOverallMastery(learning)} weakIds={getWeakContentIds(learning)} /><BadgeGrid badges={computeBadges(learning)} /><div className="glass mt-5 flex min-h-16 items-center gap-4 rounded-2xl px-4"><HardDrive size={21} /><div><strong className="text-sm">{storageMode === "persistent" ? "Stockage local actif" : "Session temporaire"}</strong><p className="mt-1 text-xs text-muted">{storageMode === "persistent" ? "Les progrès persistent après fermeture." : "Le navigateur refuse le stockage permanent."}</p></div></div><FeedbackComposer version="0.1.0" /><DataControls onExport={() => downloadLearningExport(learning)} onReset={reset} /></div>;
}
