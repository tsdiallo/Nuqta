"use client";

import { useCallback, useEffect, useState } from "react";
import { CalendarCheck, CalendarPlus, EyeOff, Gauge, Languages, Palette, Pause, PenLine, Play, Repeat1, Star } from "lucide-react";
import { useLearningStore } from "@/stores/use-learning-store";
import { loadSurah, verseText, type Surah, type SurahSummary, type Verse } from "@/features/quran/data";
import { nextSpeed } from "@/features/quran/recitation";
import { MASK_LEVELS, nextMaskLevel, type MaskLevel } from "@/features/quran/memorize";
import { TajweedLegend } from "./tajweed-legend";
import { VerseWords } from "./verse-words";
import { HoverTip, InfoTip } from "@/components/ui/info-tip";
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

  if (failed) return <p role="alert" className="mt-8 rounded-2xl bg-warning-soft p-4 text-sm">Cette sourate n’a pas pu être chargée. Ouvrez-la une fois en ligne pour la lire ensuite hors connexion.</p>;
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
  const { state, reciter } = useRecitation({ surah: surah.n, verseCount: surah.verses.length, speed: settings.speed, repeat, onVerse, label: name });

  // Opens at the verse named in the address (#v255), e.g. from a juz, a bookmark or « Reprendre ».
  useEffect(() => {
    const verse = Number(window.location.hash.match(/^#v(\d+)$/)?.[1]);
    if (!verse || verse > surah.verses.length) return;
    const scroll = () => document.getElementById(`v${verse}`)?.scrollIntoView({ block: "center" });
    scroll();
    // The Arabic font can load after this first scroll and move the verse: scroll again then.
    void document.fonts?.ready.then(scroll);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the address is only readable once mounted
    setTarget(verse);
  }, [surah.verses.length]);

  const resumeVerse = state.verse ?? target ?? (settings.lastRead?.surah === surah.n ? settings.lastRead.verse : 1);

  return (
    <div className="pb-32">
      <ReaderGuide />
      {settings.tajweed && <TajweedLegend />}
      {surah.bismillah && <p dir="rtl" lang="ar" className="mt-6 text-center font-arabic text-[1.7rem] leading-[2.2]">{surah.bismillah}</p>}
      <ol className="mt-4">
        {surah.verses.map((verse) => <VerseItem key={verse.n} surah={surah.n} name={name} verse={verse} mask={mask} translation={settings.translation} tajweed={settings.tajweed} recitation={state} actions={reciter} />)}
      </ol>
      {state.error && <p aria-live="polite" className="fixed inset-x-0 bottom-[calc(10rem+env(safe-area-inset-bottom))] z-40 mx-auto max-w-[400px] rounded-xl bg-warning-soft p-3 text-sm shadow">{state.error}</p>}
      <div role="toolbar" aria-label="Récitation" className="glass fixed inset-x-3 bottom-[calc(5.6rem+env(safe-area-inset-bottom))] z-40 mx-auto flex max-w-[406px] items-center justify-between gap-1 rounded-[1.4rem] px-2 py-1.5">
        <button type="button" onClick={() => (state.playing ? reciter.pause() : reciter.playVerse(resumeVerse))} className="btn-3d btn-primary inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-xl px-3 text-sm font-semibold">
          {state.playing ? <Pause size={18} aria-hidden /> : <Play size={18} aria-hidden />}{state.playing ? "Pause" : `Lire depuis ${resumeVerse}`}
        </button>
        <div className="flex items-center">
          <HoverTip label="Répéter le verset"><button type="button" aria-pressed={repeat} aria-label="Répéter le verset" onClick={() => setRepeat((value) => !value)} className={`grid size-10 place-items-center rounded-xl transition ${repeat ? "bg-mastery text-white" : "text-ink hover:bg-line/50"}`}><Repeat1 size={20} aria-hidden /></button></HoverTip>
          <HoverTip label="Vitesse de récitation"><button type="button" aria-label={`Vitesse ${settings.speed}×`} onClick={() => void updateQuran({ speed: nextSpeed(settings.speed) })} className="inline-flex min-h-10 items-center gap-0.5 whitespace-nowrap rounded-xl px-1 text-sm font-semibold hover:bg-line/50"><Gauge size={18} aria-hidden />{settings.speed}×</button></HoverTip>
          <HoverTip label="Couleurs du tajwid"><button type="button" aria-pressed={settings.tajweed} aria-label="Couleurs du tajwid" onClick={() => void updateQuran({ tajweed: !settings.tajweed })} className={`grid size-10 place-items-center rounded-xl transition ${settings.tajweed ? "bg-mastery text-white" : "text-ink hover:bg-line/50"}`}><Palette size={20} aria-hidden /></button></HoverTip>
          <HoverTip label="Masquer pour mémoriser"><button type="button" aria-label={`Mémoriser : ${MASK_LEVELS[mask]}`} onClick={() => setMask(nextMaskLevel)} className={`grid size-10 place-items-center rounded-xl transition ${mask > 0 ? "bg-mastery text-white" : "text-ink hover:bg-line/50"}`}><EyeOff size={20} aria-hidden /></button></HoverTip>
          <HoverTip label="Traduction française"><button type="button" aria-pressed={settings.translation} aria-label="Traduction" onClick={() => void updateQuran({ translation: !settings.translation })} className={`grid size-10 place-items-center rounded-xl transition ${settings.translation ? "bg-mastery text-white" : "text-ink hover:bg-line/50"}`}><Languages size={20} aria-hidden /></button></HoverTip>
        </div>
      </div>
      {mask > 0 && <p aria-live="polite" className="fixed inset-x-0 bottom-[calc(9.6rem+env(safe-area-inset-bottom))] z-30 mx-auto w-fit rounded-full bg-primary px-3 py-1 text-xs font-semibold text-on-primary shadow-lg">{MASK_LEVELS[mask]} · touchez un mot pour le voir</p>}
    </div>
  );
}

function VerseItem({ surah, name, verse, mask, translation, tajweed, recitation, actions }: { surah: number; name: string; verse: Verse; mask: MaskLevel; translation: boolean; tajweed: boolean; recitation: RecitationState; actions: Actions }) {
  const key = `${surah}:${verse.n}`;
  const bookmarked = useLearningStore((state) => state.learning.quran.bookmarks.includes(key));
  const inReviews = useLearningStore((state) => Boolean(state.learning.srsCards[`verse:${key}`]));
  const toggleBookmark = useLearningStore((state) => state.toggleBookmark);
  const addVerseReview = useLearningStore((state) => state.addVerseReview);
  const markVerseWritten = useLearningStore((state) => state.markVerseWritten);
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
          <button type="button" aria-expanded={writing} aria-label={`Écrire le verset ${verse.n}`} onClick={() => setWriting((value) => !value)} className={`${icon} ${writing ? "bg-primary text-on-primary" : "text-ink"}`}><PenLine size={18} aria-hidden /></button>
          <button type="button" onClick={() => (playing ? actions.pause() : actions.playVerse(verse.n, false))} aria-label={playing ? `Pause, verset ${verse.n}` : `Écouter le verset ${verse.n}`} className={`${icon} bg-surface text-ink shadow-sm`}>{playing ? <Pause size={18} aria-hidden /> : <Play size={18} aria-hidden />}</button>
        </div>
      </div>
      <VerseWords verse={verse} tajweed={tajweed} level={level} revealed={revealed} activeWord={recitation.word?.verse === verse.n ? recitation.word.word - 1 : undefined} onWord={(index, wasMasked) => { if (wasMasked) setRevealed((set) => new Set(set).add(index)); actions.playWord(verse.n, index + 1); }} />
      {translation && !(writing && fromMemory) && <p lang="fr" className="mt-2 text-[0.95rem] leading-6 text-ink/85">{verse.fr}</p>}
      {writing && <VerseWriter words={verse.words} fromMemory={fromMemory} onFromMemoryChange={setFromMemory} onClose={() => setWriting(false)} onCorrect={() => { if (fromMemory) void markVerseWritten(key); }} />}
    </li>
  );
}

// What each control of the reader does, for learners who open it for the first time.
function ReaderGuide() {
  return (
    <div className="mt-4 flex items-center gap-2 text-sm text-muted">
      <InfoTip label="Utiliser la lecture" align="start">
        <span className="block">▶ lit la sourate verset après verset ; le bouton d’un verset ne lit que lui.</span>
        <span className="mt-1 block">Touchez un <strong>mot</strong> pour l’entendre seul.</span>
        <span className="mt-1 block">⭐ met en favori, 📅 ajoute aux révisions, ✏️ fait réécrire le verset.</span>
        <span className="mt-1 block">En bas : répéter, vitesse, tajwid, masquage pour mémoriser, traduction.</span>
      </InfoTip>
      <span>Touchez un mot pour l’entendre, ou ▶ pour la récitation.</span>
    </div>
  );
}
