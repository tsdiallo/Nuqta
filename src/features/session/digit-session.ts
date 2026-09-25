import type { Digit, Lesson } from "@/features/curriculum/schema";
import { shuffle } from "./random";
import type { LearningStep, RandomSource } from "./types";

const ALL_DIGITS = ["٠", "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩"];

function withDistractors(answer: string, pool: readonly string[], random: RandomSource, count = 3): string[] {
  const others = shuffle([...new Set(pool)].filter((value) => value !== answer), random).slice(0, count);
  return shuffle([answer, ...others], random);
}

function digitSteps(lesson: Lesson, digit: Digit, random: RandomSource): { discover: LearningStep; trace: LearningStep; optional: LearningStep[]; dictation: LearningStep } {
  const prefix = `${lesson.id}:${digit.id}`;
  const lessonDigits = lesson.chiffres.map((entry) => entry.chiffre);
  const step = (id: string, stage: LearningStep["stage"], skill: LearningStep["skill"], exercise: NonNullable<LearningStep["exercise"]>, choices?: string[]): LearningStep =>
    ({ id: `${prefix}:${id}`, stage, skill, digit, exercise: { ...exercise, id: `${prefix}:${id}` }, choices, answer: exercise.reponse, challenge: false });
  return {
    discover: { id: `${prefix}:discover`, stage: "discover", digit, challenge: false },
    trace: step("trace", "trace", "trace", { id: "", type: "tracage", consigne: "Suivez la silhouette du chiffre avec votre doigt.", question: `Tracez le chiffre ${digit.nom}.`, reponse: digit.chiffre, arabe: digit.chiffre, explication: `${digit.chiffre} vaut ${digit.valeur}.` }),
    optional: [
      step("listen", "listen", "listen", { id: "", type: "ecoute_audio", consigne: "Écoutez puis choisissez le chiffre.", question: "Quel chiffre entendez-vous ?", reponse: digit.chiffre, texte_audio: digit.nom_arabe, explication: `Vous avez entendu ${digit.translitteration} : ${digit.chiffre} (${digit.valeur}).` }, withDistractors(digit.chiffre, [...lessonDigits, ...ALL_DIGITS], random)),
      step("recognize", "recognize", "recognize", { id: "", type: "reconnaissance", consigne: "Observez le chiffre.", question: "Quelle est sa valeur ?", arabe: digit.chiffre, reponse: String(digit.valeur), explication: `${digit.chiffre} vaut ${digit.valeur}.` }, withDistractors(String(digit.valeur), ALL_DIGITS.map((_, value) => String(value)), random)),
      step("read", "read", "read", { id: "", type: "lecture", consigne: "Choisissez le nom du chiffre.", question: `Comment dit-on ${digit.chiffre} en arabe ?`, reponse: digit.translitteration, explication: `${digit.chiffre} se dit ${digit.translitteration} (${digit.nom_arabe}).` }, withDistractors(digit.translitteration, lesson.chiffres.map((entry) => entry.translitteration), random)),
    ],
    dictation: { ...step("dictation", "challenge", "trace", { id: "", type: "tracage", consigne: "Écoutez, puis tracez le chiffre sans modèle.", question: "Tracez le chiffre que vous entendez.", reponse: digit.chiffre, arabe: digit.chiffre, texte_audio: digit.nom_arabe, explication: `C’était ${digit.translitteration} : ${digit.chiffre}.` }), variant: "dictation" },
  };
}

// A two-digit number read left to right; its mirror is the tempting wrong answer.
function numberStep(lesson: Lesson, random: RandomSource): LearningStep | undefined {
  const usable = lesson.chiffres.filter((digit) => digit.valeur !== 0);
  if (usable.length < 2) return undefined;
  const [tens, units] = shuffle(usable, random);
  const value = tens.valeur * 10 + units.valeur;
  const mirror = units.valeur * 10 + tens.valeur;
  const written = `${tens.chiffre}${units.chiffre}`;
  const choices = shuffle([...new Set([String(value), String(mirror), String(tens.valeur + units.valeur)])], random);
  return {
    id: `${lesson.id}:number:${value}`, stage: "challenge", skill: "read", challenge: false, choices, answer: String(value),
    exercise: { id: `${lesson.id}:number:${value}`, type: "lecture", consigne: "Un nombre se lit de gauche à droite, même dans un texte arabe.", question: "Quelle est la valeur de ce nombre ?", arabe: written, reponse: String(value), explication: `${written} = ${value} : on lit ${tens.chiffre} (${tens.valeur}) puis ${units.chiffre} (${units.valeur}).` },
  };
}

// Same shape as a letter session: each digit is discovered and traced, a few recall steps
// follow, and a final challenge mixes a dictation, a number to read and recall questions.
export function buildDigitSession(lesson: Lesson, random: RandomSource = Math.random): LearningStep[] {
  const perDigit = shuffle(lesson.chiffres, random).map((digit) => digitSteps(lesson, digit, random));
  const body = perDigit.flatMap(({ discover, trace, optional }) => [discover, trace, ...shuffle(optional, random).slice(0, 2)]);
  const bodyIds = new Set(body.map((step) => step.id));
  const recall = shuffle(perDigit.flatMap(({ optional }) => optional).filter((step) => !bodyIds.has(step.id)), random);
  const dictation = shuffle(perDigit.map(({ dictation: step }) => step), random)[0];
  const challenge = [dictation, numberStep(lesson, random), ...recall]
    .filter((step): step is LearningStep => Boolean(step))
    .slice(0, 4)
    .map((step, index): LearningStep => ({ ...step, id: `${step.id}:challenge:${index}`, stage: "challenge", challenge: true }));
  return [...body, ...shuffle(challenge, random)];
}
