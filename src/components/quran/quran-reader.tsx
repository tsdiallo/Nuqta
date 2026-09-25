"use client";

import { useCallback, useEffect, useState } from "react";
import { Gauge, Languages, Pause, Play, Repeat1 } from "lucide-react";
import { useLearningStore } from "@/stores/use-learning-store";
import { loadSurah, toArabicDigits, type Surah, type SurahSummary } from "@/features/quran/data";
import { nextSpeed } from "@/features/quran/recitation";
import { useRecitation } from "./use-recitation";

export function QuranReader({ summary }: { summary: SurahSummary }) {
  const [surah, setSurah] = useState<Surah | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    loadSurah(summary.n).then((loaded) => { if (active) setSurah(loaded); }, () => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [summary.n]);

  if (failed) return <p role="alert" className="mt-8 rounded-2xl bg-[#FFF3D8] p-4 text-sm">Cette sourate n’a pas pu être chargée. Ouvrez-la une fois en ligne pour la lire ensuite hors connexion.</p>;
  if (!surah) return <p className="mt-8 text-muted">Chargement de la sourate…</p>;
  return <SurahText surah={surah} />;
}

function SurahText({ surah }: { surah: Surah }) {
  const settings = useLearningStore((state) => state.learning.quran);
  const updateQuran = useLearningStore((state) => state.updateQuran);
  const [repeat, setRepeat] = useState(false);
  const [target, setTarget] = useState<number | null>(null);
  const onVerse = useCallback((verse: number) => {
    void updateQuran({ lastRead: { surah: surah.n, verse } });
    document.getElementById(`v${verse}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [surah.n, updateQuran]);
  const { state, reciter } = useRecitation({ surah: surah.n, verseCount: surah.verses.length, speed: settings.speed, repeat, onVerse });

  // Opens at the verse named in the address (#v255), e.g. from a juz or « Reprendre ».
  useEffect(() => {
    const verse = Number(window.location.hash.match(/^#v(\d+)$/)?.[1]);
    if (!verse || verse > surah.verses.length) return;
    document.getElementById(`v${verse}`)?.scrollIntoView({ block: "center" });
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the address is only readable once mounted
    setTarget(verse);
  }, [surah.verses.length]);

  const resumeVerse = state.verse ?? target ?? (settings.lastRead?.surah === surah.n ? settings.lastRead.verse : 1);

  return (
    <div className="pb-24">
      {surah.bismillah && <p dir="rtl" lang="ar" className="mt-6 text-center font-arabic text-[1.7rem] leading-[2.2]">{surah.bismillah}</p>}
      <ol className="mt-4">
        {surah.verses.map((verse) => {
          const current = state.verse === verse.n;
          return (
            <li key={verse.n} id={`v${verse.n}`} aria-current={current ? "true" : undefined} className={`scroll-mt-24 border-b border-line py-5 ${current ? "-mx-3 rounded-2xl bg-mastery/10 px-3" : ""}`}>
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-semibold text-muted">{surah.n}:{verse.n}</span>
                <button type="button" onClick={() => (current && state.playing ? reciter.pause() : reciter.playVerse(verse.n, false))} aria-label={current && state.playing ? `Pause, verset ${verse.n}` : `Écouter le verset ${verse.n}`} className="grid size-10 place-items-center rounded-full bg-surface text-ink shadow-sm">
                  {current && state.playing ? <Pause size={18} aria-hidden /> : <Play size={18} aria-hidden />}
                </button>
              </div>
              <p dir="rtl" lang="ar" className="mt-2 font-arabic text-[1.85rem] leading-[2.3]">
                {verse.words.map((word, index) => {
                  const active = state.word?.verse === verse.n && state.word.word === index + 1;
                  return <span key={index}><button type="button" onClick={() => reciter.playWord(verse.n, index + 1)} className={`rounded-lg px-0.5 transition ${active ? "bg-saffron/40" : "hover:bg-line/50"}`}>{word}</button>{" "}</span>;
                })}
                <span aria-label={`fin du verset ${verse.n}`} className="text-[1.4rem] text-mastery">﴿{toArabicDigits(verse.n)}﴾</span>
              </p>
              {settings.translation && <p lang="fr" className="mt-2 text-[0.95rem] leading-6 text-ink/85">{verse.fr}</p>}
            </li>
          );
        })}
      </ol>
      {state.error && <p aria-live="polite" className="fixed inset-x-0 bottom-[calc(8.5rem+env(safe-area-inset-bottom))] z-40 mx-auto max-w-[400px] rounded-xl bg-[#FFF3D8] p-3 text-sm shadow">{state.error}</p>}
      <div role="toolbar" aria-label="Récitation" className="fixed inset-x-0 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-40 mx-auto flex max-w-[430px] items-center justify-between gap-2 border-t border-line bg-surface/95 px-4 py-2 backdrop-blur">
        <button type="button" onClick={() => (state.playing ? reciter.pause() : reciter.playVerse(resumeVerse))} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-ink px-4 text-sm font-semibold text-paper">
          {state.playing ? <Pause size={18} aria-hidden /> : <Play size={18} aria-hidden />}{state.playing ? "Pause" : `Lire depuis ${resumeVerse}`}
        </button>
        <div className="flex items-center gap-1">
          <button type="button" aria-pressed={repeat} aria-label="Répéter le verset" onClick={() => setRepeat((value) => !value)} className={`grid size-11 place-items-center rounded-xl ${repeat ? "bg-mastery text-white" : "text-ink"}`}><Repeat1 size={20} aria-hidden /></button>
          <button type="button" aria-label={`Vitesse ${settings.speed}×`} onClick={() => void updateQuran({ speed: nextSpeed(settings.speed) })} className="inline-flex min-h-11 items-center gap-1 rounded-xl px-2 text-sm font-semibold"><Gauge size={18} aria-hidden />{settings.speed}×</button>
          <button type="button" aria-pressed={settings.translation} aria-label="Traduction" onClick={() => void updateQuran({ translation: !settings.translation })} className={`grid size-11 place-items-center rounded-xl ${settings.translation ? "bg-mastery text-white" : "text-ink"}`}><Languages size={20} aria-hidden /></button>
        </div>
      </div>
    </div>
  );
}
