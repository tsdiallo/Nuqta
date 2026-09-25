import type { Digit, Exercise, Letter } from "@/features/curriculum/schema";
import type { LetterSkill } from "@/features/storage/types";

export type LearningStage = "discover" | LetterSkill | "challenge";
export type RandomSource = () => number;

export type LearningStep = {
  id: string;
  stage: LearningStage;
  skill?: LetterSkill;
  letter?: Letter;
  digit?: Digit;
  exercise?: Exercise;
  choices?: string[];
  answer?: unknown;
  challenge: boolean;
  // Exercise shapes generated for the final challenge only.
  variant?: "dictation" | "assembly";
};

export type SessionAnswer = string | { skipped: true } | Record<string, unknown>;

export type SessionItemResult = {
  stepId: string;
  skill?: LetterSkill;
  correct: boolean;
  retry: boolean;
  xp: number;
};
