"use client";

import { useEffect, type ReactNode } from "react";
import { useLearningStore } from "@/stores/use-learning-store";
import { WelcomeNameDialog } from "@/components/profile/welcome-name-dialog";
import { BadgeUnlockNotifier } from "@/components/badges/badge-unlock-notifier";
import { applyTheme } from "@/features/theme/theme";
import { useStudyTimer } from "./use-study-timer";

export function LearningProvider({ children }: { children: ReactNode }) {
  const hydrate = useLearningStore((state) => state.hydrate);
  const hydrated = useLearningStore((state) => state.hydrated);
  const onboardingSeen = useLearningStore((state) => state.learning.profile.onboardingSeen);
  const setLearnerName = useLearningStore((state) => state.setLearnerName);
  const theme = useLearningStore((state) => state.learning.preferences.theme);
  useEffect(() => { void hydrate(); }, [hydrate]);
  useStudyTimer(hydrated);
  // Before hydration the stored default would override the theme booted from localStorage.
  useEffect(() => { if (hydrated) applyTheme(theme); }, [hydrated, theme]);
  const motion = useLearningStore((state) => state.learning.preferences.motion);
  useEffect(() => {
    if (motion === "reduced") document.documentElement.dataset.motion = "reduced";
    else delete document.documentElement.dataset.motion;
  }, [motion]);
  return <>{children}<BadgeUnlockNotifier />{hydrated && !onboardingSeen && <WelcomeNameDialog onSave={setLearnerName} />}</>;
}
