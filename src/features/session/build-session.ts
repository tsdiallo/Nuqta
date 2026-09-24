import type { Lesson } from "@/features/curriculum/schema";
import type { LetterSkill } from "@/features/storage/types";
import { buildLetterStepPool } from "./letter-step-pool";
import { shuffle } from "./random";
import type { LearningStep, RandomSource } from "./types";

const OPTIONAL_SKILLS: LetterSkill[] = ["listen", "recognize", "form", "read"];

function isAnswerable(step: LearningStep): boolean {
  return step.skill === "trace" || ((step.choices?.length ?? 0) > 0 && typeof step.answer === "string");
}

export function buildLessonSession(lesson: Lesson, random: RandomSource = Math.random): LearningStep[] {
  if (lesson.lettres.length === 0) return [];
  const pool = buildLetterStepPool(lesson, random);
  const orderedLetters = shuffle(lesson.lettres, random);
  const mandatory: LearningStep[] = [];

  for (const letter of orderedLetters) {
    const discover = pool.find((step) => step.letter?.id === letter.id && step.stage === "discover" && !step.challenge);
    const trace = pool.find((step) => step.letter?.id === letter.id && step.skill === "trace" && !step.challenge);
    if (discover) mandatory.push(discover);
    if (trace) mandatory.push(trace);
  }

  const capacity = Math.max(0, 24 - mandatory.length);
  const selected: LearningStep[] = [];
  const selectedIds = new Set(mandatory.map((step) => step.id));

  for (const skill of OPTIONAL_SKILLS) {
    if (selected.length >= capacity) break;
    const candidate = shuffle(pool.filter((step) => step.skill === skill && !step.challenge && !selectedIds.has(step.id)), random)[0];
    if (candidate) {
      selected.push(candidate);
      selectedIds.add(candidate.id);
    }
  }

  const remaining = shuffle(pool.filter((step) => step.stage !== "discover" && step.skill !== "trace" && !selectedIds.has(step.id) && isAnswerable(step)), random);
  for (const candidate of remaining) {
    if (selected.length >= capacity) break;
    selected.push(candidate);
    selectedIds.add(candidate.id);
  }

  const challengeStart = Math.max(0, selected.length - 4);
  for (let index = challengeStart; index < selected.length; index += 1) {
    selected[index] = { ...selected[index], stage: "challenge", challenge: true };
  }

  return [...mandatory, ...selected];
}
