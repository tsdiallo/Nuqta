"use client";

import { useEffect, type ReactNode } from "react";
import { useLearningStore } from "@/stores/use-learning-store";

export function LearningProvider({ children }: { children: ReactNode }) {
  const hydrate = useLearningStore((state) => state.hydrate);
  useEffect(() => { void hydrate(); }, [hydrate]);
  return children;
}
