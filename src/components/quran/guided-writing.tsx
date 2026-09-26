"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Check, Pause, Play } from "lucide-react";
import { useLearningStore } from "@/stores/use-learning-store";
import { loadSurah, type Surah, type SurahSummary } from "@/features/quran/data";
import { nextVerseToWrite } from "@/features/quran/writing-path";
import { useRecitation } from "./use-recitation";
import { VerseWords } from "./verse-words";
import { verseTextClass } from "@/features/quran/display";
import { VerseWriter } from "./verse-writer";

export function GuidedWriting({ summary, next }: { summary: SurahSummary; next?: SurahSummary }) {
  const [surah, setSurah] = useState<Surah | null>(null);
  const [failed, setFailed] = useState(false);
  const hydrated = useLearningStore((state) => state.hydrated);
  useEffect(() => {
    let active = true;
    loadSurah(summary.n).then((loaded) => { if (active) setSurah(loaded); }, () => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [summary.n]);
  if (failed) return <p role="alert" className="mt-8 rounded-2xl bg-warning-soft p-4 text-sm">Cette sourate n’a pas pu être chargée. Ouvrez-la une fois en ligne pour l’écrire ensuite hors connexion.</p>;
  // The verse to resume at is chosen once, from the saved progress: wait for it to be loaded.
  if (!surah || !hydrated) return <p className="mt-8 text-muted">Chargement de la sourate…</p>;
  return <Steps surah={surah} next={next} />;
}

type Step = "copy" | "memory";

function Steps({ surah, next }: { surah: Surah; next?: SurahSummary }) {
  const written = useLearningStore((state) => state.learning.quran.written);
  const tajweed = useLearningStore((state) => state.learning.quran.tajweed);
  const speed = useLearningStore((state) => state.learning.quran.speed);
  const markVerseWritten = useLearningStore((state) => state.markVerseWritten);
  const [verseNumber, setVerseNumber] = useState(() => nextVerseToWrite(surah.n, surah.verses.length, written) ?? 1);
  const [step, setStep] = useState<Step>("copy");
  const [round, setRound] = useState(0);
  const [finished, setFinished] = useState(() => nextVerseToWrite(surah.n, surah.verses.length, written) === null);
  const display = useLearningStore((state) => state.learning.quran);
  const { state, reciter } = useRecitation({ surah: surah.n, verseCount: surah.verses.length, speed, repeat: 1, onVerse: noop, reciter: display.reciter });
  const verse = surah.verses[verseNumber - 1];
  const done = written.filter((key) => key.startsWith(`${surah.n}:`)).length;

  function onCorrect() {
    if (step === "copy") { setStep("memory"); setRound((value) => value + 1); return; }
    void markVerseWritten(`${surah.n}:${verse.n}`);
    const following = verse.n < surah.verses.length ? verse.n + 1 : null;
    if (following === null) { setFinished(true); return; }
    setVerseNumber(following);
    setStep("copy");
    setRound((value) => value + 1);
  }

  if (finished) return (
    <div className="mt-6 rounded-[1.5rem] glass p-6 text-center">
      <span className="mx-auto grid size-14 place-items-center rounded-full bg-mastery/15 text-mastery"><Check size={28} aria-hidden /></span>
      <h2 className="mt-4 font-serif text-2xl font-bold">Sourate écrite de mémoire</h2>
      <p className="mt-2 text-muted">Les {surah.verses.length} versets sont écrits. Qu’Allah vous en fasse profiter.</p>
      {next && <Link href={`/coran/${next.n}/ecrire`} className="btn-3d btn-primary mt-6 flex min-h-12 items-center justify-center rounded-2xl bg-primary font-semibold text-on-primary">Sourate suivante : {next.name}</Link>}
      <button type="button" onClick={() => { setFinished(false); setVerseNumber(1); setStep("copy"); setRound((value) => value + 1); }} className="mt-3 flex min-h-12 w-full items-center justify-center rounded-2xl border border-line font-semibold">Réécrire depuis le début</button>
    </div>
  );

  const playing = state.playing && state.verse === verse.n;
  return (
    <div className="pb-10">
      <div role="progressbar" aria-label="Versets écrits de mémoire" aria-valuemin={0} aria-valuemax={surah.verses.length} aria-valuenow={done} className="mt-4 h-2 overflow-hidden rounded-full bg-line/70"><div className="h-full rounded-full bg-mastery" style={{ width: `${(done / surah.verses.length) * 100}%` }} /></div>
      <p className="mt-2 text-xs font-semibold text-muted">{done}/{surah.verses.length} versets écrits de mémoire</p>
      <section aria-labelledby="guided-step" className="mt-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-saffron">Verset {verse.n} · étape {step === "copy" ? "1" : "2"} sur 2</p>
            <h2 id="guided-step" className="mt-1 font-serif text-xl font-bold">{step === "copy" ? "Écoutez, puis recopiez" : "Écrivez-le de mémoire"}</h2>
          </div>
          <button type="button" onClick={() => (playing ? reciter.pause() : reciter.playVerse(verse.n, false))} aria-label={playing ? "Pause" : `Écouter le verset ${verse.n}`} className="grid size-12 shrink-0 place-items-center rounded-full bg-surface shadow-sm">{playing ? <Pause size={20} aria-hidden /> : <Play size={20} aria-hidden />}</button>
        </div>
        <VerseWords verse={verse} tajweed={tajweed} level={step === "memory" ? 3 : 0} onWord={(index) => reciter.playWord(verse.n, index + 1)} textClass={verseTextClass(display)} />
        {step === "copy" && <p lang="fr" className="mt-1 text-[0.95rem] leading-6 text-ink/85">{verse.fr}</p>}
        {state.error && <p aria-live="polite" className="mt-2 text-sm text-muted">{state.error}</p>}
      </section>
      <VerseWriter key={round} words={verse.words} fromMemory={step === "memory"} onCorrect={onCorrect} />
    </div>
  );
}

function noop() {}
