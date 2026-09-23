import type { LearningStateV1 } from "./types";

export function serializeLearningExport(state: LearningStateV1, now = new Date()): string {
  return JSON.stringify({ ...state, exportedAt: now.toISOString() }, null, 2);
}

export function downloadLearningExport(state: LearningStateV1) {
  const blob = new Blob([serializeLearningExport(state)], { type: "application/json;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `nuqta-progression-${new Date().toISOString().slice(0, 10)}.json`;
  anchor.click();
  URL.revokeObjectURL(url);
}
