import type { LetterSkill, SkillSummary } from "@/features/storage/types";

export type SessionProgress = {
  total: number;
  answered: number;
  correct: number;
  combo: number;
  bestCombo: number;
  xp: number;
  fastAnswers: number;
  retryCounts: Record<string, number>;
  skills: Partial<Record<LetterSkill, SkillSummary>>;
};

export type SessionAttempt = {
  stepId: string;
  skill?: LetterSkill;
  correct: boolean;
  retry: boolean;
  scored?: boolean;
  // Answered within FAST_ANSWER_MS; only ever adds a bonus, never costs anything.
  fast?: boolean;
};

export const FAST_ANSWER_MS = 6000;
export const FAST_BONUS_XP = 5;

export function createSessionProgress(total: number): SessionProgress {
  return { total, answered: 0, correct: 0, combo: 0, bestCombo: 0, xp: 0, fastAnswers: 0, retryCounts: {}, skills: {} };
}

export function recordSessionAnswer(progress: SessionProgress, attempt: SessionAttempt): SessionProgress {
  if (attempt.scored === false) return progress;
  const combo = attempt.correct ? progress.combo + 1 : 0;
  const fast = attempt.correct && !attempt.retry && attempt.fast === true;
  const skills = { ...progress.skills };
  if (attempt.skill) {
    const previous = skills[attempt.skill] ?? { correct: 0, total: 0 };
    skills[attempt.skill] = { correct: previous.correct + (attempt.correct ? 1 : 0), total: previous.total + 1 };
  }
  return {
    ...progress,
    answered: progress.answered + 1,
    correct: progress.correct + (attempt.correct ? 1 : 0),
    combo,
    bestCombo: Math.max(progress.bestCombo, combo),
    xp: progress.xp + (attempt.correct ? (attempt.retry ? 4 : 10) : 0) + (fast ? FAST_BONUS_XP : 0),
    fastAnswers: progress.fastAnswers + (fast ? 1 : 0),
    retryCounts: attempt.correct ? progress.retryCounts : { ...progress.retryCounts, [attempt.stepId]: (progress.retryCounts[attempt.stepId] ?? 0) + 1 },
    skills,
  };
}

// An item is offered at most this many times; after the last failure it is not queued again.
export const MAX_ATTEMPTS = 3;

export function canRetry(stepId: string, progress: SessionProgress): boolean {
  return (progress.retryCounts[stepId] ?? 0) < MAX_ATTEMPTS;
}

export function buildSessionSummary(progress: SessionProgress) {
  return { ...progress, score: progress.answered ? progress.correct / progress.answered : 0, mistakes: progress.answered - progress.correct };
}
