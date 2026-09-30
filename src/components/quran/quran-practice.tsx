"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Check, RotateCcw, X } from "lucide-react";
import { useLearningStore } from "@/stores/use-learning-store";
import { loadSurah, verseText, type Surah, type SurahSummary } from "@/features/quran/data";
import { buildQuranSession, EXERCISE_XP, isOrderCorrect, type NextVerseExercise, type OrderExercise, type QuranExercise, type TajweedExercise } from "@/features/quran/exercises";
import { TAJWEED_RULES } from "@/features/quran/tajweed";
import { PASS_THRESHOLD } from "@/features/progress/model";
import { Confetti } from "@/components/ui/confetti";

const TITLES = { next: "Quel verset vient ensuite ?", order: "Remettez les mots dans l’ordre", tajweed: "Quelle règle de tajwid est surlignée ?" } as const;

// A session of Quran exercises on one surah, built from its imported text.
export function QuranPractice({ summary }: { summary: SurahSummary }) {
  const [surah, setSurah] = useState<Surah | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    loadSurah(summary.n).then((loaded) => { if (active) setSurah(loaded); }, () => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [summary.n]);
  if (failed) return <p role="alert" className="mt-8 rounded-2xl bg-warning-soft p-4 text-sm">Cette sourate n’a pas pu être chargée. Ouvrez-la une fois en ligne pour vous exercer ensuite hors connexion.</p>;
  if (!surah) return <p className="mt-8 text-muted">Chargement des exercices…</p>;
  return <PracticeSession surah={surah} name={summary.name} />;
}

type Answer = { correct: boolean };

function PracticeSession({ surah, name }: { surah: Surah; name: string }) {
  const [round, setRound] = useState(0);
  const [exercises, setExercises] = useState<QuranExercise[]>(() => buildQuranSession(surah));
  const [position, setPosition] = useState(0);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [missed, setMissed] = useState<number[]>([]);
  const [saved, setSaved] = useState(false);
  const completeQuranSession = useLearningStore((state) => state.completeQuranSession);
  const exercise = exercises[position];
  const answered = answers.length > position;
  const correctCount = answers.filter((answer) => answer.correct).length;

  function answer(correct: boolean) {
    setAnswers((current) => [...current, { correct }]);
    if (!correct && exercise.kind !== "tajweed") setMissed((current) => (current.includes(exercise.verse) ? current : [...current, exercise.verse]));
  }

  function next() {
    const following = position + 1;
    setPosition(following);
    if (following === exercises.length && !saved) {
      setSaved(true);
      const score = exercises.length === 0 ? 0 : correctCount / exercises.length;
      void completeQuranSession({ surah: surah.n, score, xp: correctCount * EXERCISE_XP, missed: missed.map((verse) => ({ key: `${surah.n}:${verse}`, reference: `${name} ${surah.n}:${verse}`, text: verseText(surah.verses[verse - 1]) })) });
    }
  }

  function restart() {
    setExercises(buildQuranSession(surah));
    setRound((value) => value + 1);
    setPosition(0);
    setAnswers([]);
    setMissed([]);
    setSaved(false);
  }

  if (exercises.length === 0) return <p className="mt-8 text-muted">Cette sourate est trop courte pour ces exercices.</p>;

  if (position >= exercises.length) {
    const score = correctCount / exercises.length;
    return (
      <section aria-label="Résultat" className="animate-pop glass relative mt-6 overflow-hidden rounded-[1.6rem] p-6 text-center">
        {score >= PASS_THRESHOLD && <Confetti />}
        <p className="font-serif text-4xl font-bold">{Math.round(score * 100)} %</p>
        <p className="mt-2 font-semibold">{correctCount} / {exercises.length} bonnes réponses · +{correctCount * EXERCISE_XP} XP</p>
        <p className="mt-2 text-sm leading-6 text-muted">{score >= PASS_THRESHOLD ? "Étape validée : bravo !" : "Visez 80 % pour valider l’étape."}{missed.length > 0 ? ` Les versets manqués (${missed.join(", ")}) sont ajoutés à vos révisions.` : ""}</p>
        <div className="mt-5 grid gap-2">
          <button type="button" onClick={restart} className="btn-3d btn-primary inline-flex min-h-12 items-center justify-center gap-2 rounded-xl font-semibold"><RotateCcw size={17} aria-hidden />Recommencer</button>
          <Link href={`/coran/${surah.n}`} className="btn-3d btn-soft inline-flex min-h-12 items-center justify-center rounded-xl font-semibold">Relire la sourate</Link>
          <Link href="/memoriser" className="inline-flex min-h-11 items-center justify-center text-sm font-semibold text-muted">Retour à Mémoriser</Link>
        </div>
      </section>
    );
  }

  return (
    <div className="mt-5">
      <div role="progressbar" aria-label="Progression des exercices" aria-valuemin={0} aria-valuemax={exercises.length} aria-valuenow={position} className="h-2 overflow-hidden rounded-full bg-line/70"><span className="block h-full rounded-full bg-mastery transition-[width]" style={{ width: `${(position / exercises.length) * 100}%` }} /></div>
      <p className="mt-2 text-xs font-semibold text-muted">Exercice {position + 1} / {exercises.length}</p>
      <h2 className="mt-3 font-serif text-xl font-bold">{TITLES[exercise.kind]}</h2>
      {exercise.kind === "next" && <NextVerse key={`${round}-${position}`} exercise={exercise} onAnswer={answer} />}
      {exercise.kind === "order" && <OrderWords key={`${round}-${position}`} exercise={exercise} onAnswer={answer} />}
      {exercise.kind === "tajweed" && <TajweedRule key={`${round}-${position}`} exercise={exercise} onAnswer={answer} />}
      {answered && (
        <div role="status" className={`animate-rise mt-4 flex items-center gap-2 rounded-2xl p-3 text-sm font-semibold ${answers[position].correct ? "bg-mastery/15" : "bg-warning-soft"}`}>
          {answers[position].correct ? <Check size={18} className="animate-badge-pop rounded-full text-mastery" aria-hidden /> : <X size={18} className="animate-shake" aria-hidden />}
          {answers[position].correct ? "Juste !" : "Pas tout à fait : la bonne réponse est indiquée."}
        </div>
      )}
      {answered && <button type="button" onClick={next} className="btn-3d btn-primary mt-3 min-h-12 w-full rounded-xl font-semibold">{position + 1 === exercises.length ? "Voir le résultat" : "Continuer"}</button>}
    </div>
  );
}

const optionClass = (state: "idle" | "right" | "wrong") => `w-full rounded-2xl border px-4 py-3 transition ${state === "right" ? "border-mastery bg-mastery/15" : state === "wrong" ? "border-transparent bg-warning-soft" : "border-line bg-surface hover:bg-line/40"}`;

function NextVerse({ exercise, onAnswer }: { exercise: NextVerseExercise; onAnswer(correct: boolean): void }) {
  const [chosen, setChosen] = useState<number | null>(null);
  const expected = exercise.verse + 1;
  return (
    <>
      <p className="mt-1 text-sm text-muted">Après le verset {exercise.verse} :</p>
      <p dir="rtl" lang="ar" className="mt-2 rounded-2xl bg-paper px-4 py-3 font-arabic text-[1.6rem] leading-[2.2]">{exercise.prompt}</p>
      <div className="mt-3 grid gap-2">
        {exercise.options.map((option) => {
          const state = chosen === null ? "idle" : option.verse === expected ? "right" : option.verse === chosen ? "wrong" : "idle";
          return <button key={option.verse} type="button" disabled={chosen !== null} aria-pressed={chosen === option.verse} onClick={() => { setChosen(option.verse); onAnswer(option.verse === expected); }} className={`${optionClass(state)} text-right`}><span dir="rtl" lang="ar" className="block font-arabic text-xl leading-[2.1]">{option.text}</span></button>;
        })}
      </div>
    </>
  );
}

function OrderWords({ exercise, onAnswer }: { exercise: OrderExercise; onAnswer(correct: boolean): void }) {
  const [chosen, setChosen] = useState<number[]>([]);
  const [checked, setChecked] = useState<boolean | null>(null);
  const remaining = exercise.shuffled.filter((index) => !chosen.includes(index));
  const chip = "min-h-12 rounded-xl border border-line bg-surface px-3 font-arabic text-xl";
  return (
    <>
      <p className="mt-1 text-sm leading-6 text-muted">Verset {exercise.verse} · sens (Hamidullah) : {exercise.fr}</p>
      <div role="group" dir="rtl" lang="ar" aria-label="Votre verset" className={`mt-3 flex min-h-16 flex-wrap gap-2 rounded-2xl border-2 border-dashed p-2 ${checked === null ? "border-line" : checked ? "border-mastery" : "border-saffron"}`}>
        {chosen.map((index) => <button key={index} type="button" disabled={checked !== null} onClick={() => setChosen((current) => current.filter((other) => other !== index))} className={`${chip} bg-primary/10`}>{exercise.words[index]}</button>)}
      </div>
      <div role="group" dir="rtl" lang="ar" aria-label="Mots à placer" className="mt-3 flex flex-wrap gap-2">
        {remaining.map((index) => <button key={index} type="button" disabled={checked !== null} onClick={() => setChosen((current) => [...current, index])} className={chip}>{exercise.words[index]}</button>)}
      </div>
      {checked === null
        ? <button type="button" disabled={remaining.length > 0} onClick={() => { const correct = isOrderCorrect(exercise, chosen); setChecked(correct); onAnswer(correct); }} className="btn-3d btn-soft mt-4 min-h-12 w-full rounded-xl font-semibold disabled:opacity-50">Vérifier</button>
        : !checked && <p dir="rtl" lang="ar" title="Le verset dans l’ordre" className="mt-3 rounded-2xl bg-mastery/10 px-4 py-2 font-arabic text-xl leading-[2.1]">{exercise.words.join(" ")}</p>}
    </>
  );
}

function TajweedRule({ exercise, onAnswer }: { exercise: TajweedExercise; onAnswer(correct: boolean): void }) {
  const [chosen, setChosen] = useState<string | null>(null);
  return (
    <>
      <p className="mt-1 text-sm text-muted">Verset {exercise.verse} : regardez la partie surlignée.</p>
      {/* Once answered, the rule's colour shows as an underline (drawn in the mark's colour) while
          the letters stay in ink: the tajwid palette is too light to be read as text. */}
      <p dir="rtl" lang="ar" className="mt-2 rounded-2xl bg-paper px-4 py-3 font-arabic text-[1.6rem] leading-[2.4]">
        {exercise.segments.map((word, wordIndex) => (
          <span key={wordIndex}>
            {wordIndex > 0 && " "}
            {word.map((segment, segmentIndex) => wordIndex === exercise.target.word && segmentIndex === exercise.target.segment
              ? <mark key={segmentIndex} data-target className={`rounded bg-saffron/35 px-0.5 ${chosen ? `tj-${exercise.answer} underline decoration-4 underline-offset-8` : "text-ink"}`}><span className="text-ink">{segment.text}</span></mark>
              : <span key={segmentIndex}>{segment.text}</span>)}
          </span>
        ))}
      </p>
      <div className="mt-3 grid gap-2">
        {exercise.options.map((code) => {
          const state = chosen === null ? "idle" : code === exercise.answer ? "right" : code === chosen ? "wrong" : "idle";
          return <button key={code} type="button" disabled={chosen !== null} aria-pressed={chosen === code} onClick={() => { setChosen(code); onAnswer(code === exercise.answer); }} className={`${optionClass(state)} text-left text-sm font-semibold`}>{TAJWEED_RULES[code]}</button>;
        })}
      </div>
    </>
  );
}
