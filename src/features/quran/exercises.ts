import { shuffle } from "@/features/session/random";
import type { RandomSource } from "@/features/session/types";
import { verseText, type Surah } from "./data";
import { TAJWEED_GROUPS, tajweedGroupOf, tajweedSegments, type Segment, type TajweedCode } from "./tajweed";

// Exercises made from an imported surah only: its verses, their words and the tajweed rules
// marked on its text. Nothing is typed by hand.

export type NextVerseExercise = { kind: "next"; verse: number; prompt: string; options: { verse: number; text: string }[] };
export type OrderExercise = { kind: "order"; verse: number; words: readonly string[]; shuffled: number[]; fr: string };
export type TajweedExercise = { kind: "tajweed"; verse: number; segments: Segment[][]; target: { word: number; segment: number }; answer: TajweedCode; options: TajweedCode[] };
export type QuranExercise = NextVerseExercise | OrderExercise | TajweedExercise;

export const SESSION_SIZE = 8;
export const EXERCISE_XP = 10;
const ORDER_WORDS = { min: 3, max: 9 };

const pick = <T,>(items: readonly T[], random: RandomSource): T => items[Math.floor(random() * items.length)];

// « Quel verset vient ensuite ? »: the next verse among two others of the same surah.
export function nextVerseExercises(surah: Surah, random: RandomSource): NextVerseExercise[] {
  const verses = surah.verses;
  if (verses.length < 3) return [];
  return verses.slice(0, -1).flatMap((verse, index) => {
    const next = verses[index + 1];
    const others = shuffle(verses.filter((other) => other.n !== verse.n && other.n !== next.n && verseText(other) !== verseText(next)), random).slice(0, 2);
    if (others.length < 2) return [];
    return [{ kind: "next" as const, verse: verse.n, prompt: verseText(verse), options: shuffle([next, ...others], random).map((option) => ({ verse: option.n, text: verseText(option) })) }];
  });
}

// « Remettre dans l'ordre »: the words of a short verse, shuffled.
export function orderExercises(surah: Surah, random: RandomSource): OrderExercise[] {
  return surah.verses.filter((verse) => verse.words.length >= ORDER_WORDS.min && verse.words.length <= ORDER_WORDS.max).map((verse) => {
    const indices = verse.words.map((_, index) => index);
    let shuffled = shuffle(indices, random);
    // Never the verse already in order (compared on the words, as some words repeat).
    for (let attempt = 0; shuffled.map((index) => verse.words[index]).join(" ") === verse.words.join(" ") && attempt < 10; attempt += 1) shuffled = shuffle(indices, random);
    return { kind: "order" as const, verse: verse.n, words: verse.words, shuffled, fr: verse.fr };
  }).filter((exercise) => exercise.shuffled.map((index) => exercise.words[index]).join(" ") !== exercise.words.join(" "));
}

// « Reconnaître la règle »: a piece of text marked with a rule, among rules of other colors.
// One exercise per rule and verse, so a short surah still offers several.
export function tajweedExercises(surah: Surah, random: RandomSource): TajweedExercise[] {
  return surah.verses.flatMap((verse) => {
    const segments = tajweedSegments(verse);
    const marked = segments.flatMap((word, wordIndex) => word.flatMap((segment, segmentIndex) => (segment.rule ? [{ word: wordIndex, segment: segmentIndex, rule: segment.rule }] : [])));
    const byRule = new Map<TajweedCode, typeof marked>();
    for (const mark of marked) byRule.set(mark.rule, [...(byRule.get(mark.rule) ?? []), mark]);
    return [...byRule.values()].map((marks) => ({ verse, segments, target: pick(marks, random) }));
  }).map(({ verse, segments, target }) => {
    const others = shuffle(TAJWEED_GROUPS.filter((_, index) => index !== tajweedGroupOf(target.rule)), random).slice(0, 3).map((group) => pick(group, random));
    return { kind: "tajweed" as const, verse: verse.n, segments, target: { word: target.word, segment: target.segment }, answer: target.rule, options: shuffle([target.rule, ...others], random) };
  });
}

// A session mixing the three kinds, as evenly as the surah allows.
export function buildQuranSession(surah: Surah, random: RandomSource = Math.random, size = SESSION_SIZE): QuranExercise[] {
  const pools: QuranExercise[][] = [nextVerseExercises(surah, random), orderExercises(surah, random), tajweedExercises(surah, random)].map((pool) => shuffle<QuranExercise>(pool, random));
  const session: QuranExercise[] = [];
  for (let round = 0; session.length < size && pools.some((pool) => pool.length > round); round += 1) {
    for (const pool of pools) if (pool[round] && session.length < size) session.push(pool[round]);
  }
  return shuffle(session, random);
}

export const isOrderCorrect = (exercise: OrderExercise, chosen: readonly number[]) =>
  chosen.length === exercise.words.length && chosen.map((index) => exercise.words[index]).join(" ") === exercise.words.join(" ");
