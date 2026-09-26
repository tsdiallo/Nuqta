"use client";

import { useEffect } from "react";
import { useLearningStore } from "@/stores/use-learning-store";
import { IDLE_AFTER_MS, STUDY_PATH } from "@/features/progress/study-time";

const TICK_MS = 15_000;
const SAVE_EVERY_S = 60;

// Counts the time spent on study pages while the app is visible and the learner is active,
// and saves it every minute and when the app is left.
export function useStudyTimer(enabled: boolean) {
  const addStudyTime = useLearningStore((state) => state.addStudyTime);
  useEffect(() => {
    if (!enabled) return;
    let last = Date.now();
    let lastInput = Date.now();
    let pending = 0;
    const flush = () => { if (pending >= 1) { void addStudyTime(pending); pending = 0; } };
    const count = () => {
      const now = Date.now();
      const elapsed = Math.min(now - last, TICK_MS * 2) / 1000;
      last = now;
      if (document.visibilityState === "visible" && now - lastInput < IDLE_AFTER_MS && STUDY_PATH.test(window.location.pathname)) pending += elapsed;
      if (pending >= SAVE_EVERY_S) flush();
    };
    const onInput = () => { lastInput = Date.now(); };
    // Hidden: save what was counted. Visible again: the time away does not count.
    const onHide = () => { if (document.visibilityState === "hidden") flush(); else last = Date.now(); };
    const timer = window.setInterval(count, TICK_MS);
    const events = ["pointerdown", "keydown", "scroll", "touchstart"] as const;
    for (const name of events) window.addEventListener(name, onInput, { passive: true });
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", flush);
    return () => {
      window.clearInterval(timer);
      for (const name of events) window.removeEventListener(name, onInput);
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", flush);
      count();
      flush();
    };
  }, [enabled, addStudyTime]);
}
