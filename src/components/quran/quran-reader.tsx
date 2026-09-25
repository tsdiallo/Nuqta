"use client";

import { useCallback, useEffect, useState } from "react";
import { CalendarCheck, CalendarPlus, EyeOff, Gauge, Languages, Pause, PenLine, Play, Repeat1, Star } from "lucide-react";
import { useLearningStore } from "@/stores/use-learning-store";
import { loadSurah, toArabicDigits, verseText, type Surah, type SurahSummary, type Verse } from "@/features/quran/data";
import { nextSpeed } from "@/features/quran/recitation";
import { MASK_LEVELS, maskWord, nextMaskLevel, type MaskLevel } from "@/features/quran/memorize";
import type { RecitationState } from "@/features/quran/reciter";
import { useRecitation } from "./use-recitation";
import { VerseWriter } from "./verse-writer";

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
  return <SurahText surah={surah} name={summary.name} />;
}

type Actions = { playVerse(verse: number, continuous?: boolean): void; playWord(verse: number, word: number): void; pause(): void };

function SurahText({ surah, name }: { surah: Surah; name: string }) {
  const settings = useLearningStore((state) => state.learning.quran);
  const updateQuran = useLearningStore((state) => state.updateQuran);
  const [repeat, setRepeat] = useState(false);
  const [mask, setMask] = useState<MaskLevel>(0);
  const [target, setTarget] = useState<number | null>(null);
  const onVerse = useCallback((verse: number) => {
    void updateQuran({ lastRead: { surah: surah.n, verse } });
    document.getElementById(`v${verse}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [surah.n, updateQuran]);
  const { state, reciter } = useRecitation({ surah: surah.n, verseCount: surah.verses.length, speed: settings.speed, repeat, onVerse });

  // Opens at the verse named in the address (#v255), e.g. from a juz, a bookmark or « Reprendre ».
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
        {surah.verses.map((verse) => <VerseItem key={verse.n} surah={surah.n} name={name} verse={verse} mask={mask} translation={settings.translation} recitation={state} actions={reciter} />)}
      </ol>
      {state.error && <p aria-live="polite" className="fixed inset-x-0 bottom-[calc(8.5rem+env(safe-area-inset-bottom))] z-40 mx-auto max-w-[400px] rounded-xl bg-[#FFF3D8] p-3 text-sm shadow">{state.error}</p>}
      <div role="toolbar" aria-label="Récitation" className="fixed inset-x-0 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-40 mx-auto flex max-w-[430px] items-center justify-between gap-1 border-t border-line bg-surface/95 px-3 py-2 backdrop-blur">
        <button type="button" onClick={() => (state.playing ? reciter.pause() : reciter.playVerse(resumeVerse))} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-ink px-3 text-sm font-semibold text-paper">
          {state.playing ? <Pause size={18} aria-hidden /> : <Play size={18} aria-hidden />}{state.playing ? "Pause" : `Lire depuis ${resumeVerse}`}
        </button>
        <div className="flex items-center">
          <button type="button" aria-pressed={repeat} aria-label="Répéter le verset" onClick={() => setRepeat((value) => !value)} className={`grid size-11 place-items-center rounded-xl ${repeat ? "bg-mastery text-white" : "text-ink"}`}><Repeat1 size={20} aria-hidden /></button>
          <button type="button" aria-label={`Vitesse ${settings.speed}×`} onClick={() => void updateQuran({ speed: nextSpeed(settings.speed) })} className="inline-flex min-h-11 items-center gap-0.5 rounded-xl px-1.5 text-sm font-semibold"><Gauge size={18} aria-hidden />{settings.speed}×</button>
          <button type="button" aria-label={`Mémoriser : ${MASK_LEVELS[mask]}`} onClick={() => setMask(nextMaskLevel)} className={`grid size-11 place-items-center rounded-xl ${mask > 0 ? "bg-mastery text-white" : "text-ink"}`}><EyeOff size={20} aria-hidden /></button>
          <button type="button" aria-pressed={settings.translation} aria-label="Traduction" onClick={() => void updateQuran({ translation: !settings.translation })} className={`grid size-11 place-items-center rounded-xl ${settings.translation ? "bg-mastery text-white" : "text-ink"}`}><Languages size={20} aria-hidden /></button>
        </div>
      </div>
      {mask > 0 && <p aria-live="polite" className="fixed inset-x-0 bottom-[calc(8.25rem+env(safe-area-inset-bottom))] z-30 mx-auto w-fit rounded-full bg-ink px-3 py-1 text-xs font-semibold text-paper">{MASK_LEVELS[mask]} · touchez un mot pour le voir</p>}
    </div>
  );
}

function VerseItem({ surah, name, verse, mask, translation, recitation, actions }: { surah: number; name: string; verse: Verse; mask: MaskLevel; translation: boolean; recitation: RecitationState; actions: Actions }) {
  const key = `${surah}:${verse.n}`;
  const bookmarked = useLearningStore((state) => state.learning.quran.bookmarks.includes(key));
  const inReviews = useLearningStore((state) => Boolean(state.learning.srsCards[`verse:${key}`]));
  const toggleBookmark = useLearningStore((state) => state.toggleBookmark);
  const addVerseReview = useLearningStore((state) => state.addVerseReview);
  const [writing, setWriting] = useState(false);
  const [fromMemory, setFromMemory] = useState(false);
  const [revealed, setRevealed] = useState<ReadonlySet<number>>(new Set());
  const current = recitation.verse === verse.n;
  const playing = current && recitation.playing;
  const level: MaskLevel = writing && fromMemory ? 3 : mask;
  const icon = "grid size-10 place-items-center rounded-full";

  return (
    <li id={`v${verse.n}`} aria-current={current ? "true" : undefined} className={`scroll-mt-24 border-b border-line py-5 ${current ? "-mx-3 rounded-2xl bg-mastery/10 px-3" : ""}`}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-muted">{key}</span>
        <div className="flex items-center gap-1">
          <button type="button" aria-pressed={bookmarked} aria-label={`Favori, verset ${verse.n}`} onClick={() => void toggleBookmark(key)} className={`${icon} ${bookmarked ? "text-saffron" : "text-muted"}`}><Star size={18} fill={bookmarked ? "currentColor" : "none"} aria-hidden /></button>
          <button type="button" disabled={inReviews} aria-label={inReviews ? `Verset ${verse.n} dans les révisions` : `Réviser le verset ${verse.n}`} onClick={() => void addVerseReview({ key, reference: `${name} ${key}`, text: verseText(verse) })} className={`${icon} ${inReviews ? "text-mastery" : "text-muted"}`}>{inReviews ? <CalendarCheck size={18} aria-hidden /> : <CalendarPlus size={18} aria-hidden />}</button>
          <button type="button" aria-expanded={writing} aria-label={`Écrire le verset ${verse.n}`} onClick={() => setWriting((value) => !value)} className={`${icon} ${writing ? "bg-ink text-paper" : "text-ink"}`}><PenLine size={18} aria-hidden /></button>
          <button type="button" onClick={() => (playing ? actions.pause() : actions.playVerse(verse.n, false))} aria-label={playing ? `Pause, verset ${verse.n}` : `Écouter le verset ${verse.n}`} className={`${icon} bg-surface text-ink shadow-sm`}>{playing ? <Pause size={18} aria-hidden /> : <Play size={18} aria-hidden />}</button>
        </div>
      </div>
      <p dir="rtl" lang="ar" className="mt-2 font-arabic text-[1.85rem] leading-[2.3]">
        {verse.words.map((word, index) => {
          const active = recitation.word?.verse === verse.n && recitation.word.word === index + 1;
          const { shown, hidden } = revealed.has(index) ? { shown: word, hidden: "" } : maskWord(word, index, level);
          const masked = hidden !== "";
          return (
            <span key={index}>
              <button type="button" aria-label={masked ? `Mot ${index + 1} masqué` : undefined} data-masked={masked || undefined} onClick={() => { if (masked) setRevealed((set) => new Set(set).add(index)); actions.playWord(verse.n, index + 1); }} className={`rounded-lg px-0.5 transition ${active ? "bg-saffron/40" : "hover:bg-line/50"}`}>
                {shown}{masked && <span aria-hidden className="rounded bg-line/80 text-transparent">{hidden}</span>}
              </button>{" "}
            </span>
          );
        })}
        <span aria-label={`fin du verset ${verse.n}`} className="text-[1.4rem] text-mastery">﴿{toArabicDigits(verse.n)}﴾</span>
      </p>
      {translation && !(writing && fromMemory) && <p lang="fr" className="mt-2 text-[0.95rem] leading-6 text-ink/85">{verse.fr}</p>}
      {writing && <VerseWriter words={verse.words} fromMemory={fromMemory} onFromMemoryChange={setFromMemory} onClose={() => setWriting(false)} />}
    </li>
  );
}
