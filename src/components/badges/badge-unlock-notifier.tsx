"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { computeBadges, type BadgeStatus } from "@/features/progress/badges";
import { useLearningStore } from "@/stores/use-learning-store";
import { BadgeIcon } from "./badge-icon";

const VISIBLE_MS = 4500;

// Announces badges earned while the app is open. Badges already earned when the saved
// progress loads are not re-announced, so nothing extra needs to be stored.
export function BadgeUnlockNotifier() {
  const [queue, setQueue] = useState<BadgeStatus[]>([]);

  useEffect(() => useLearningStore.subscribe((state, previous) => {
    if (!state.hydrated || !previous.hydrated || state.learning === previous.learning) return;
    const before = new Set(computeBadges(previous.learning).filter((badge) => badge.earned).map((badge) => badge.id));
    const fresh = computeBadges(state.learning).filter((badge) => badge.earned && !before.has(badge.id));
    if (fresh.length) setQueue((current) => [...current, ...fresh]);
  }), []);

  const badge = queue[0];
  useEffect(() => {
    if (!badge) return;
    const timeout = window.setTimeout(() => setQueue((current) => current.slice(1)), VISIBLE_MS);
    return () => window.clearTimeout(timeout);
  }, [badge]);

  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 top-3 z-[80] mx-auto max-w-[430px] px-3">
      {badge && (
        <div className="pointer-events-auto flex items-center gap-3 rounded-2xl border border-saffron/50 bg-surface p-3 shadow-[0_12px_30px_rgba(8,46,74,0.2)]">
          <span className="grid size-11 shrink-0 place-items-center rounded-full bg-saffron text-ink"><BadgeIcon name={badge.icon} /></span>
          <span className="min-w-0 flex-1"><span className="block text-xs font-semibold uppercase tracking-[0.12em] text-saffron">Nouveau badge !</span><strong className="block">{badge.title}</strong><span className="block text-xs text-muted">{badge.description}</span></span>
          <button type="button" aria-label="Fermer" onClick={() => setQueue((current) => current.slice(1))} className="grid size-10 place-items-center rounded-full text-muted"><X size={18} /></button>
        </div>
      )}
    </div>
  );
}
