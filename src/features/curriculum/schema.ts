import { z } from "zod";

export const exerciseTypes = [
  "appariement",
  "composition",
  "ecoute_audio",
  "formes_contextuelles",
  "lecture",
  "qcm",
  "reconnaissance",
  "tracage",
] as const;

export const exerciseSchema = z.object({
  id: z.string().min(1),
  type: z.enum(exerciseTypes),
  consigne: z.string().default(""),
  question: z.string().default(""),
  propositions: z.array(z.string()).optional(),
  reponse: z.unknown().optional(),
  reponses: z.unknown().optional(),
  explication: z.string().optional(),
  arabe: z.string().optional(),
  // A Quranic verse (« 1:2 »): its Arabic is then the imported text (scripts/sync-curriculum-quran.mjs).
  coran: z.string().regex(/^\d{1,3}:\d{1,3}$/).optional(),
  francais: z.string().optional(),
  audio: z.string().optional(),
}).passthrough();

export const letterSchema = z.object({
  id: z.string().min(1),
  lettre: z.string().min(1),
  nom: z.string(),
  nom_arabe: z.string(),
  translitteration: z.string(),
  prononciation: z.string(),
  audio: z.string().optional(),
  formes: z.record(z.string(), z.string()),
  attachable: z.boolean(),
  trace: z.array(z.unknown()).default([]),
  exemples: z.array(z.object({ ar: z.string(), fr: z.string(), sens: z.string().optional() }).passthrough()).default([]),
}).passthrough();

// Arabic-Indic digits ٠–٩, kept apart from `lettres` so the audited alphabet stays exactly 28 letters.
export const digitSchema = z.object({
  id: z.string().min(1),
  chiffre: z.string().min(1),
  valeur: z.number().int().min(0).max(9),
  nom: z.string(),
  nom_arabe: z.string(),
  translitteration: z.string(),
}).passthrough();

export const lessonSchema = z.object({
  id: z.string().min(1),
  titre: z.string(),
  lettres: z.array(letterSchema).default([]),
  chiffres: z.array(digitSchema).default([]),
  exercices: z.array(exerciseSchema).default([]),
}).passthrough();

export const unitSchema = z.object({
  id: z.string().min(1),
  titre: z.string(),
  lecons: z.array(lessonSchema),
}).passthrough();

export const levelSchema = z.object({
  id: z.string().min(1),
  niveau: z.number().int().nonnegative(),
  titre: z.string(),
  description: z.string(),
  prerequis: z.array(z.string()).default([]),
  objectifs: z.array(z.string()).default([]),
  unites: z.array(unitSchema),
  test_de_passage: z.object({
    titre: z.string(),
    seuil: z.number().min(0).max(1),
    nombre_questions: z.number().int().positive(),
    types: z.array(z.enum(exerciseTypes)),
  }).passthrough(),
}).passthrough();

export const curriculumSchema = z.object({
  meta: z.object({
    application: z.string(),
    sens_ecriture: z.string(),
    seuil_deblocage_defaut: z.number(),
    langue_interface: z.string(),
    version: z.string(),
  }).passthrough(),
  niveaux: z.array(levelSchema),
}).passthrough();

export type Exercise = z.infer<typeof exerciseSchema>;
export type Letter = z.infer<typeof letterSchema>;
export type Digit = z.infer<typeof digitSchema>;
export type Lesson = z.infer<typeof lessonSchema>;
export type Unit = z.infer<typeof unitSchema>;
export type Level = z.infer<typeof levelSchema>;
export type Curriculum = z.infer<typeof curriculumSchema>;

export function parseCurriculum(input: unknown): Curriculum {
  return curriculumSchema.parse(input);
}
