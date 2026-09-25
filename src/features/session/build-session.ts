import type { Lesson } from "@/features/curriculum/schema";
import type { LetterSkill } from "@/features/storage/types";
import { buildDigitSession } from "./digit-session";
import { buildLetterStepPool } from "./letter-step-pool";
import { shuffle } from "./random";
import type { LearningStep, RandomSource } from "./types";

const OPTIONAL_SKILLS: LetterSkill[] = ["listen", "recognize", "form", "read"];

function isAnswerable(step: LearningStep): boolean {
  return step.exercise?.type === "tracage"
    || (step.exercise?.type === "appariement" && Array.isArray(step.exercise.reponses) && step.exercise.reponses.length > 0)
    || ((step.choices?.length ?? 0) > 0 && typeof step.answer === "string");
}

export function buildLessonSession(lesson: Lesson, random: RandomSource = Math.random): LearningStep[] {
  if (lesson.chiffres.length > 0) return buildDigitSession(lesson, random);
  if (lesson.lettres.length === 0) return [];
  const pool = buildLetterStepPool(lesson, random);
  const orderedLetters = shuffle(lesson.lettres, random);
  const mandatoryCount = orderedLetters.length * 2;
  const capacity = Math.max(0, 24 - mandatoryCount - 4);
  const selected: LearningStep[] = [];
  const selectedIds = new Set<string>();

  for (const skill of OPTIONAL_SKILLS) {
    if (selected.length >= capacity) break;
    const candidate = shuffle(pool.filter((step) => step.skill === skill && !step.challenge && !step.variant && !selectedIds.has(step.id)), random)[0];
    if (candidate) {
      selected.push(candidate);
      selectedIds.add(candidate.id);
    }
  }

  const remaining = shuffle(pool.filter((step) => !step.challenge && !step.variant && step.stage !== "discover" && step.skill !== "trace" && !selectedIds.has(step.id) && isAnswerable(step)), random);
  for (const candidate of remaining) {
    if (selected.length >= capacity) break;
    selected.push(candidate);
    selectedIds.add(candidate.id);
  }

  const body: LearningStep[] = [];
  for (const letter of orderedLetters) {
    const discover = pool.find((step) => step.letter?.id === letter.id && step.stage === "discover" && !step.challenge);
    const trace = pool.find((step) => step.letter?.id === letter.id && step.skill === "trace" && !step.challenge && !step.variant);
    if (discover) body.push(discover);
    body.push(...selected.filter((step) => step.letter?.id === letter.id && step.skill === "listen"));
    if (trace) body.push(trace);
    for (const skill of ["recognize", "form", "read"] satisfies LetterSkill[]) {
      body.push(...selected.filter((step) => step.letter?.id === letter.id && step.skill === skill));
    }
  }

  const curated = shuffle(pool.filter((step) => step.challenge && isAnswerable(step)), random)[0];
  // The final challenge always mixes in the two production exercises when the lesson allows them.
  const dictation = shuffle(pool.filter((step) => step.variant === "dictation"), random)[0];
  const assembly = shuffle(pool.filter((step) => step.variant === "assembly"), random)[0];
  const generatedBySkill = shuffle(OPTIONAL_SKILLS, random).map((skill) => shuffle(pool.filter((step) => !step.challenge && !step.variant && step.skill === skill && isAnswerable(step)), random)[0]);
  const challengeSources = shuffle([curated, dictation, assembly, ...generatedBySkill].filter((step): step is LearningStep => Boolean(step)).slice(0, 4), random);
  const challenge = challengeSources.map((step, index): LearningStep => ({ ...step, id: `${step.id}:challenge:${index}`, stage: "challenge", challenge: true }));

  return [...body, ...challenge];
}
