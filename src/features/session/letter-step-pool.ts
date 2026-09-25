import { ARABIC_LETTER_AUDIO } from "@/features/audio/catalog";
import type { Exercise, Lesson, Letter } from "@/features/curriculum/schema";
import type { LetterSkill } from "@/features/storage/types";
import { distractorTiles, wordTiles } from "./assembly";
import { shuffle, uniqueNormalized } from "./random";
import type { LearningStep, RandomSource } from "./types";

function choiceSet(answer: string, candidates: readonly string[], random: RandomSource, limit = 4): string[] {
  const distractors = shuffle(uniqueNormalized(candidates).filter((value) => value.normalize("NFC") !== answer.trim().normalize("NFC")), random);
  return shuffle([answer, ...distractors.slice(0, Math.max(1, limit - 1))], random);
}

function exerciseStep(letter: Letter, stage: LetterSkill, exercise: Exercise, choices: string[], answer: unknown): LearningStep {
  return { id: exercise.id, stage, skill: stage, letter, exercise, choices, answer, challenge: false };
}

function generatedLetterSteps(lesson: Lesson, letter: Letter, random: RandomSource): LearningStep[] {
  const prefix = `${lesson.id}:${letter.id}`;
  const otherLetters = lesson.lettres.map((entry) => entry.lettre);
  const alphabet = Object.keys(ARABIC_LETTER_AUDIO);
  const example = letter.exemples[0];
  const formValues = uniqueNormalized(Object.values(letter.formes));
  const otherForms = lesson.lettres.flatMap((entry) => Object.values(entry.formes));
  const formAnswer = formValues[Math.floor(random() * formValues.length)] ?? letter.lettre;
  const formName = Object.entries(letter.formes).find(([, value]) => value === formAnswer)?.[0] ?? "isolée";
  const steps: LearningStep[] = [
    { id: `${prefix}:discover`, stage: "discover", letter, challenge: false },
    exerciseStep(letter, "listen", {
      id: `${prefix}:listen`, type: "ecoute_audio", consigne: "Écoutez puis choisissez la lettre.", question: "Quelle lettre entendez-vous ?", reponse: letter.lettre, audio: letter.audio, explication: `Vous avez entendu ${letter.nom}.`,
    }, choiceSet(letter.lettre, [...otherLetters, ...alphabet], random), letter.lettre),
    exerciseStep(letter, "trace", {
      id: `${prefix}:trace`, type: "tracage", consigne: "Suivez le guide avec votre doigt ou votre souris.", question: `Tracez la lettre ${letter.nom}.`, reponse: letter.lettre, arabe: letter.lettre, explication: `Le tracé de ${letter.nom} se construit en suivant le guide.`,
    }, [], letter.lettre),
  ];

  if (example) {
    const visibleLetters = new Set(Array.from(example.ar.normalize("NFD")).filter((value) => /\p{Script=Arabic}/u.test(value) && !/\p{Mark}/u.test(value)));
    const recognitionCandidates = [...otherLetters, ...alphabet].filter((value) => value === letter.lettre || !visibleLetters.has(value.normalize("NFC")));
    steps.push(exerciseStep(letter, "recognize", {
      id: `${prefix}:recognize`, type: "reconnaissance", consigne: "Observez le mot vocalisé.", question: "Quelle lettre étudiée reconnaissez-vous ?", arabe: example.ar, reponse: letter.lettre, explication: `${example.ar} contient la lettre ${letter.nom}.`,
    }, choiceSet(letter.lettre, recognitionCandidates, random), letter.lettre));
  }

  steps.push(exerciseStep(letter, "form", {
    id: `${prefix}:form`, type: "formes_contextuelles", consigne: `Repérez la forme ${formName}.`, question: `Quelle est la forme ${formName} de ${letter.nom} ?`, arabe: letter.lettre, reponse: formAnswer, explication: `La forme ${formName} de ${letter.nom} est ${formAnswer}.`,
  }, choiceSet(formAnswer, [...formValues, ...otherForms], random), formAnswer));

  // Final-challenge only: hear the letter, then trace it with no model on screen.
  steps.push({
    id: `${prefix}:dictation`, stage: "challenge", skill: "trace", letter, variant: "dictation", challenge: false, answer: letter.lettre,
    exercise: { id: `${prefix}:dictation`, type: "tracage", consigne: "Écoutez, puis tracez la lettre sans modèle.", question: "Tracez la lettre que vous entendez.", reponse: letter.lettre, arabe: letter.lettre, audio: letter.audio, explication: `C’était ${letter.nom} : ${letter.lettre}.` },
  });

  const tiles = example ? wordTiles(example.ar) : [];
  if (example && tiles.length >= 2) {
    // Final-challenge only: rebuild the vocalized word from its letters, right to left.
    const word = tiles.join("");
    const decoys = distractorTiles(tiles, shuffle(otherLetters.filter((value) => value !== letter.lettre), random), 1);
    steps.push({
      id: `${prefix}:assembly`, stage: "challenge", skill: "form", letter, variant: "assembly", challenge: false, answer: word, choices: shuffle([...tiles, ...decoys], random),
      exercise: { id: `${prefix}:assembly`, type: "composition", consigne: "Touchez les lettres dans l’ordre de lecture, de droite à gauche.", question: `Formez le mot « ${example.fr} »${example.sens ? ` (${example.sens})` : ""}.`, reponse: word, explication: `${word} s’écrit ${tiles.join(" + ")}.` },
    });
  }

  if (example) {
    const readings = lesson.lettres.flatMap((entry) => entry.exemples.map((item) => item.fr));
    steps.push(exerciseStep(letter, "read", {
      id: `${prefix}:read`, type: "lecture", consigne: "Lisez le mot de droite à gauche.", question: "Comment lit-on ce mot ?", arabe: example.ar, reponse: example.fr, explication: `${example.ar} se lit ${example.fr}${example.sens ? ` et signifie « ${example.sens} »` : ""}.`,
    }, choiceSet(example.fr, [...readings, letter.translitteration, letter.nom], random), example.fr));
  }

  return steps;
}

function skillForExercise(exercise: Exercise): LetterSkill | undefined {
  if (exercise.type === "ecoute_audio") return "listen";
  if (exercise.type === "tracage") return "trace";
  if (exercise.type === "formes_contextuelles") return "form";
  if (exercise.type === "lecture") return "read";
  if (exercise.type === "reconnaissance") return "recognize";
  return undefined;
}

export function buildLetterStepPool(lesson: Lesson, random: RandomSource = Math.random): LearningStep[] {
  const generated = lesson.lettres.flatMap((letter) => generatedLetterSteps(lesson, letter, random));
  const curated = lesson.exercices.map((exercise): LearningStep => {
    const choices = exercise.propositions ? shuffle(uniqueNormalized(exercise.propositions), random) : undefined;
    return {
      id: `${lesson.id}:curated:${exercise.id}`,
      stage: "challenge",
      skill: skillForExercise(exercise),
      exercise: { ...exercise, propositions: choices ?? exercise.propositions },
      choices,
      answer: exercise.reponse ?? exercise.reponses,
      challenge: true,
    };
  });
  return [...generated, ...curated];
}
