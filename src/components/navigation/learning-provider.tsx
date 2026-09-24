"use client";

import { useEffect, type ReactNode } from "react";
import { useLearningStore } from "@/stores/use-learning-store";
import { WelcomeNameDialog } from "@/components/profile/welcome-name-dialog";

export function LearningProvider({ children }: { children: ReactNode }) {
  const hydrate = useLearningStore((state) => state.hydrate);
  const hydrated = useLearningStore((state) => state.hydrated);
  const onboardingSeen = useLearningStore((state) => state.learning.profile.onboardingSeen);
  const setLearnerName = useLearningStore((state) => state.setLearnerName);
  useEffect(() => { void hydrate(); }, [hydrate]);
  return <>{children}{hydrated && !onboardingSeen && <WelcomeNameDialog onSave={setLearnerName} />}</>;
}
