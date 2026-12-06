"use client";

import { Fragment, startTransition, useCallback, useEffect, useState } from "react";
import { CalendarCheck, CalendarPlus, EyeOff, Gauge, Languages, Mic, NotebookPen, Palette, Pause, PenLine, Play, Repeat, SlidersHorizontal, Star } from "lucide-react";
import { useLearningStore } from "@/stores/use-learning-store";
import { loadSurah, verseText, type Surah, type SurahSummary, type Verse } from "@/features/quran/data";
import { nextRepeat, nextSpeed, repeatLabel } from "@/features/quran/recitation";
import { verseTextClass } from "@/features/quran/display";
import { ReaderSettings } from "./reader-settings";
import { MASK_LEVELS, nextMaskLevel, type MaskLevel } from "@/features/quran/memorize";
import { TajweedLegend } from "./tajweed-legend";
import { VerseWords } from "./verse-words";
import { HoverTip, InfoTip } from "@/components/ui/info-tip";
import type { Reciter, RecitationState } from "@/features/quran/reciter";
import { loadTimings, wordAt, type SurahTimings } from "@/features/quran/timings";
import type { ReciterId } from "@/features/quran/data";
import { VerseRecorder } from "./verse-recorder";
import { useRecitation } from "./use-recitation";
import { VerseWriter } from "./verse-writer";
import { VerseStudy, VerseNotes } from "./verse-study";
import { loadTranslation, translationById, type SurahTranslation, type TranslationId } from "@/features/quran/translations";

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

// The word being recited, from the word timings of the chosen reciter (null while none is heard).
function useSpokenWord(reciter: Reciter, state: RecitationState, reciterId: ReciterId | null, surah: number): number | null {
  const [timings, setTimings] = useState<SurahTimings | null>(null);
  const [word, setWord] = useState<number | null>(null);
  useEffect(() => {
    let active = true;
    if (reciterId) void loadTimings(reciterId, surah).then((loaded) => { if (active) setTimings(loaded); });
    return () => { active = false; setTimings(null); };
  }, [reciterId, surah]);
  const following = timings !== null && state.playing && state.turn === null && state.verse !== null;
  useEffect(() => {
    if (!following || state.verse === null) return;
    const segments = timings?.[state.verse - 1];
    let frame = 0;
    const tick = () => {
      const position = reciter.position();
      const next = position === null ? null : wordAt(segments, position);
      setWord((current) => (current === next ? current : next));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(frame); setWord(null); };
  }, [following, reciter, state.verse, timings]);
  return following ? word : null;
}

// The chosen translations of the open surah: undefined while loading, null if unavailable.
function useTranslations(surah: Surah, ids: readonly TranslationId[]) {
  const [loaded, setLoaded] = useState<Partial<Record<TranslationId, SurahTranslation | null>>>({});
  const wanted = ids.join(",");
  useEffect(() => {
    let active = true;
    for (const id of wanted.split(",") as TranslationId[]) {
      void loadTranslation(id, surah.n, surah.verses).then((translation) => { if (active) setLoaded((current) => ({ ...current, [id]: translation })); });
    }
    return () => { active = false; };
  }, [surah, wanted]);
  return loaded;
}

// A long surah (Al-Baqara: 286 verses, some 25 000 elements) is drawn in steps: the first
// verses at once, the rest while the device is idle, so the page shows and answers quickly,
// even on a TV. showUpTo(n) draws at least up to verse n (a verse opened from its address, or
// the one being recited).
const FIRST_VERSES = 20;
const NEXT_VERSES = 24;

function useProgressiveVerses(total: number): [number, (verse: number) => void] {
  const [shown, setShown] = useState(() => Math.min(total, FIRST_VERSES));
  useEffect(() => {
    if (shown >= total) return;
    const more = () => startTransition(() => setShown((count) => Math.min(total, count + NEXT_VERSES)));
    if ("requestIdleCallback" in window) {
      const id = window.requestIdleCallback(more, { timeout: 400 });
      return () => window.cancelIdleCallback(id);
    }
    const id = setTimeout(more, 60);
    return () => clearTimeout(id);
  }, [shown, total]);
  const showUpTo = useCallback((verse: number) => setShown((count) => Math.max(count, Math.min(total, verse + 8))), [total]);
  return [shown, showUpTo];
}

type Translations = { ids: readonly TranslationId[]; loaded: Partial<Record<TranslationId, SurahTranslation | null>> };

function SurahText({ surah, name }: { surah: Surah; name: string }) {
  const settings = useLearningStore((state) => state.learning.quran);
  const updateQuran = useLearningStore((state) => state.updateQuran);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const closeSettings = useCallback(() => setSettingsOpen(false), []);
  const [mask, setMask] = useState<MaskLevel>(0);
  const [target, setTarget] = useState<number | null>(null);
  const [shown, showUpTo] = useProgressiveVerses(surah.verses.length);
  const onVerse = useCallback((verse: number) => {
    void updateQuran({ lastRead: { surah: surah.n, verse } });
    showUpTo(verse);
    requestAnimationFrame(() => document.getElementById(`v${verse}`)?.scrollIntoView({ behavior: "smooth", block: "center" }));
  }, [surah.n, updateQuran, showUpTo]);
  const recordVerseRead = useLearningStore((state) => state.recordVerseRead);
  const onRecited = useCallback((verse: number) => { void recordVerseRead(`${surah.n}:${verse}`); }, [surah.n, recordVerseRead]);
  const loadedTranslations = useTranslations(surah, settings.translations);
  const translations: Translations = { ids: settings.translations, loaded: loadedTranslations };
  const { state, reciter } = useRecitation({ surah: surah.n, verseCount: surah.verses.length, speed: settings.speed, repeat: settings.repeat, onVerse, onRecited, label: name, reciter: settings.reciter, echo: { enabled: settings.echo, pause: settings.echoPause } });
  const spokenWord = useSpokenWord(reciter, state, settings.follow ? settings.reciter : null, surah.n);

  // Opens at the verse named in the address (#v255), e.g. from a juz, a bookmark or « Reprendre ».
  useEffect(() => {
    const verse = Number(window.location.hash.match(/^#v(\d+)$/)?.[1]);
    if (!verse || verse > surah.verses.length) return;
    showUpTo(verse);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the address is only readable once mounted
    setTarget(verse);
  }, [surah.verses.length, showUpTo]);
  const targetShown = target !== null && shown >= target;
  useEffect(() => {
    if (!targetShown) return;
    const scroll = () => document.getElementById(`v${target}`)?.scrollIntoView({ block: "center" });
    scroll();
    // The Arabic font can load after this first scroll and move the verse: scroll again then.
    void document.fonts?.ready.then(scroll);
  }, [target, targetShown]);

  const resumeVerse = state.verse ?? target ?? (settings.lastRead?.surah === surah.n ? settings.lastRead.verse : 1);

  return (
    <div className="pb-32">
      <div className="mt-4 flex items-center justify-between gap-2">
        <ReaderGuide />
        <button type="button" onClick={() => setSettingsOpen(true)} className="btn-3d btn-soft inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl px-3 text-sm font-semibold"><SlidersHorizontal size={17} aria-hidden />Réglages</button>
      </div>
      {settingsOpen && <ReaderSettings preview={verseText(surah.verses[0])} onClose={closeSettings} />}
      {settings.tajweed && <TajweedLegend />}
      {surah.bismillah && <p dir="rtl" lang="ar" className="ink-rtl mx-auto mt-6 w-fit text-center font-arabic text-[1.7rem] leading-[2.2]">{surah.bismillah}</p>}
      <ol className="mt-4">
        {surah.verses.slice(0, shown).map((verse, index) => (
          <Fragment key={verse.n}>
            {(index === 0 || surah.verses[index - 1].page !== verse.page) && <li aria-hidden className="flex items-center gap-3 pt-5 text-[0.7rem] font-bold uppercase tracking-[0.14em] text-muted"><span className="rule-reveal h-px flex-1 origin-right bg-line" />Page {verse.page} · Juz {verse.juz}<span className="rule-reveal h-px flex-1 origin-left bg-line" /></li>}
            <VerseItem surah={surah.n} name={name} verse={verse} mask={mask} translation={settings.translation ? translations : null} tajweed={settings.tajweed} textClass={verseTextClass(settings)} recitation={state} actions={reciter} spokenWord={state.verse === verse.n ? spokenWord : null} />
          </Fragment>
        ))}
      </ol>
      {state.error && <p aria-live="polite" className="fixed inset-x-0 bottom-[calc(10rem+env(safe-area-inset-bottom))] z-40 mx-auto max-w-[400px] tv:bottom-24 rounded-xl bg-warning-soft p-3 text-sm shadow">{state.error}</p>}
      <div role="toolbar" aria-label="Récitation" className="glass fixed inset-x-3 bottom-[calc(5.6rem+env(safe-area-inset-bottom))] z-40 mx-auto flex max-w-[406px] tv:bottom-5 tv:max-w-[560px] items-center justify-between gap-1 rounded-[1.4rem] px-2 py-1.5">
        <button type="button" aria-label={state.playing ? "Pause" : `Lire depuis ${resumeVerse}`} onClick={() => (state.playing ? reciter.pause() : reciter.playVerse(resumeVerse))} className="btn-3d btn-primary inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-xl px-3 text-sm font-semibold">
          {state.playing ? <Pause size={18} aria-hidden /> : <Play size={18} aria-hidden />}<span aria-hidden>{state.playing ? "Pause" : `Lire ${resumeVerse}`}</span>
        </button>
        <div className="flex items-center">
          <HoverTip label="Répétitions par verset"><button type="button" aria-label={`Répétitions : ${settings.repeat === 0 ? "sans fin" : settings.repeat}`} onClick={() => void updateQuran({ repeat: nextRepeat(settings.repeat) })} className={`inline-flex min-h-10 items-center gap-0.5 whitespace-nowrap rounded-xl px-1 text-sm font-semibold transition ${settings.repeat !== 1 ? "bg-primary text-on-primary" : "text-ink hover:bg-line/50"}`}><Repeat size={17} aria-hidden />{repeatLabel(settings.repeat)}</button></HoverTip>
          <HoverTip label="Vitesse de récitation"><button type="button" aria-label={`Vitesse ${settings.speed}×`} onClick={() => void updateQuran({ speed: nextSpeed(settings.speed) })} className="inline-flex min-h-10 items-center gap-0.5 whitespace-nowrap rounded-xl px-1 text-sm font-semibold hover:bg-line/50"><Gauge size={18} aria-hidden />{settings.speed}×</button></HoverTip>
          <HoverTip label="Couleurs du tajwid"><button type="button" aria-pressed={settings.tajweed} aria-label="Couleurs du tajwid" onClick={() => void updateQuran({ tajweed: !settings.tajweed })} className={`grid size-10 place-items-center rounded-xl transition ${settings.tajweed ? "bg-primary text-on-primary" : "text-ink hover:bg-line/50"}`}><Palette size={20} aria-hidden /></button></HoverTip>
          <HoverTip label="Masquer pour mémoriser"><button type="button" aria-label={`Mémoriser : ${MASK_LEVELS[mask]}`} onClick={() => setMask(nextMaskLevel)} className={`grid size-10 place-items-center rounded-xl transition ${mask > 0 ? "bg-primary text-on-primary" : "text-ink hover:bg-line/50"}`}><EyeOff size={20} aria-hidden /></button></HoverTip>
          <HoverTip label="Traduction française"><button type="button" aria-pressed={settings.translation} aria-label="Traduction" onClick={() => void updateQuran({ translation: !settings.translation })} className={`grid size-10 place-items-center rounded-xl transition ${settings.translation ? "bg-primary text-on-primary" : "text-ink hover:bg-line/50"}`}><Languages size={20} aria-hidden /></button></HoverTip>
        </div>
      </div>
      {state.turn && <YourTurn key={state.turn.until} duration={state.turn.duration} />}
      {mask > 0 && <p aria-live="polite" className="fixed inset-x-0 bottom-[calc(9.6rem+env(safe-area-inset-bottom))] z-30 tv:bottom-24 mx-auto w-fit rounded-full bg-primary px-3 py-1 text-xs font-semibold text-on-primary shadow-lg">{MASK_LEVELS[mask]} · touchez un mot pour le voir</p>}
    </div>
  );
}

function VerseItem({ surah, name, verse, mask, translation, tajweed, textClass, recitation, actions, spokenWord }: { surah: number; name: string; verse: Verse; mask: MaskLevel; translation: Translations | null; tajweed: boolean; textClass: string; spokenWord: number | null; recitation: RecitationState; actions: Actions }) {
  const key = `${surah}:${verse.n}`;
  const bookmarked = useLearningStore((state) => state.learning.quran.bookmarks.includes(key));
  const inReviews = useLearningStore((state) => Boolean(state.learning.srsCards[`verse:${key}`]));
  const toggleBookmark = useLearningStore((state) => state.toggleBookmark);
  const addVerseReview = useLearningStore((state) => state.addVerseReview);
  const markVerseWritten = useLearningStore((state) => state.markVerseWritten);
  const [writing, setWriting] = useState(false);
  const [recording, setRecording] = useState(false);
  const [studying, setStudying] = useState(false);
  const [fromMemory, setFromMemory] = useState(false);
  const [revealed, setRevealed] = useState<ReadonlySet<number>>(new Set());
  const current = recitation.verse === verse.n;
  const playing = current && recitation.playing;
  const level: MaskLevel = writing && fromMemory ? 3 : mask;
  const icon = "grid size-10 place-items-center rounded-full";

  return (
    <li id={`v${verse.n}`} aria-current={current ? "true" : undefined} className={`verse-glow verse-item scroll-mt-24 border-b border-line py-5 ${current ? "-mx-3 rounded-2xl bg-mastery/10 px-3" : ""}`}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-muted">{key}</span>
        <div className="flex items-center gap-1">
          <button type="button" aria-pressed={bookmarked} aria-label={`Favori, verset ${verse.n}`} onClick={() => void toggleBookmark(key)} className={`${icon} ${bookmarked ? "text-saffron" : "text-muted"}`}><Star size={18} fill={bookmarked ? "currentColor" : "none"} aria-hidden /></button>
          <button type="button" disabled={inReviews} aria-label={inReviews ? `Verset ${verse.n} dans les révisions` : `Réviser le verset ${verse.n}`} onClick={() => void addVerseReview({ key, reference: `${name} ${key}`, text: verseText(verse) })} className={`${icon} ${inReviews ? "text-mastery" : "text-muted"}`}>{inReviews ? <CalendarCheck size={18} aria-hidden /> : <CalendarPlus size={18} aria-hidden />}</button>
          <button type="button" aria-expanded={studying} aria-label={`Notes et collections, verset ${verse.n}`} onClick={() => setStudying((value) => !value)} className={`${icon} ${studying ? "bg-primary text-on-primary" : "text-ink"}`}><NotebookPen size={18} aria-hidden /></button>
          <button type="button" aria-expanded={recording} aria-label={`M’enregistrer, verset ${verse.n}`} onClick={() => setRecording((value) => !value)} className={`${icon} ${recording ? "bg-primary text-on-primary" : "text-ink"}`}><Mic size={18} aria-hidden /></button>
          <button type="button" aria-expanded={writing} aria-label={`Écrire le verset ${verse.n}`} onClick={() => setWriting((value) => !value)} className={`${icon} ${writing ? "bg-primary text-on-primary" : "text-ink"}`}><PenLine size={18} aria-hidden /></button>
          <button type="button" onClick={() => (playing ? actions.pause() : actions.playVerse(verse.n, false))} aria-label={playing ? `Pause, verset ${verse.n}` : `Écouter le verset ${verse.n}`} className={`${icon} bg-surface text-ink shadow-sm`}>{playing ? <Pause size={18} aria-hidden /> : <Play size={18} aria-hidden />}</button>
        </div>
      </div>
      <div className="verse-reveal"><VerseWords verse={verse} tajweed={tajweed} textClass={textClass} level={level} revealed={revealed} activeWord={recitation.word?.verse === verse.n ? recitation.word.word - 1 : spokenWord !== null ? spokenWord - 1 : undefined} onWord={(index, wasMasked) => { if (wasMasked) setRevealed((set) => new Set(set).add(index)); actions.playWord(verse.n, index + 1); }} /></div>
      {translation && !(writing && fromMemory) && <div className="verse-reveal-late"><VerseTranslations verse={verse.n} translations={translation} /></div>}
      <VerseNotes verseKey={key} words={verse.words} />
      {studying && <VerseStudy verseKey={key} verse={verse.n} words={verse.words} onClose={() => setStudying(false)} />}
      {recording && <VerseRecorder recordingKey={key} onPlayReference={() => actions.playVerse(verse.n, false)} onClose={() => setRecording(false)} />}
      {writing && <VerseWriter words={verse.words} fromMemory={fromMemory} onFromMemoryChange={setFromMemory} onClose={() => setWriting(false)} onCorrect={() => { if (fromMemory) void markVerseWritten(key); }} />}
    </li>
  );
}

// Each chosen translation, unchanged, with its translator when several are compared,
// and the translator's footnotes (QuranEnc) behind a disclosure.
function VerseTranslations({ verse, translations }: { verse: number; translations: Translations }) {
  const compare = translations.ids.length > 1 || translations.ids[0] !== "hamidullah";
  return (
    <div className={`fade-soft ${compare ? "mt-3 grid gap-2" : "mt-2"}`}>
      {translations.ids.map((id) => {
        const surah = translations.loaded[id];
        const entry = surah?.[verse - 1];
        const body = surah === undefined ? <p className="text-sm text-muted">Chargement de la traduction…</p>
          : !entry ? <p className="text-sm text-muted">Traduction indisponible : ouvrez la sourate une fois en ligne.</p>
          : <>
              <p lang="fr" className="text-[0.95rem] leading-6 text-ink/85">{entry.text}</p>
              {entry.notes && <details className="mt-1 text-sm"><summary className="cursor-pointer font-semibold text-muted">Notes du traducteur</summary><p lang="fr" className="mt-1 whitespace-pre-line leading-6 text-ink/80">{entry.notes}</p></details>}
            </>;
        return compare
          ? <section key={id} aria-label={`Traduction ${translationById(id).name}`} className="rounded-xl border border-line bg-surface/60 px-3 py-2"><h3 className="text-xs font-bold uppercase tracking-[0.08em] text-muted">{translationById(id).name}</h3><div className="mt-1">{body}</div></section>
          : <div key={id}>{body}</div>;
      })}
    </div>
  );
}

// What each control of the reader does, for learners who open it for the first time.
function ReaderGuide() {
  return (
    <div className="flex min-w-0 items-center gap-2 text-sm text-muted">
      <InfoTip label="Utiliser la lecture" align="start">
        <span className="block">▶ lit la sourate verset après verset ; le bouton d’un verset ne lit que lui.</span>
        <span className="mt-1 block">Touchez un <strong>mot</strong> pour l’entendre seul.</span>
        <span className="mt-1 block">Pendant la récitation, le mot prononcé s’allume.</span>
        <span className="mt-1 block">⭐ met en favori, 📅 ajoute aux révisions, 📓 ajoute une note ou range le verset dans une collection, 🎙 vous enregistre, ✏️ fait réécrire le verset.</span>
        <span className="mt-1 block">En bas : répétitions (×1, ×3, ×5, ×10, ∞), vitesse, tajwid, masquage pour mémoriser, traduction.</span>
        <span className="mt-1 block">« Réglages » : récitateur, mode « Écouter → répéter », traductions à comparer, taille et police du texte.</span>
      </InfoTip>
      <span>Touchez un mot pour l’entendre, ou ▶ pour la récitation.</span>
    </div>
  );
}

// « Écouter → répéter »: the learner's turn, with the time left as a shrinking bar.
function YourTurn({ duration }: { duration: number }) {
  return (
    <div role="status" className="fixed inset-x-4 bottom-[calc(10rem+env(safe-area-inset-bottom))] z-40 mx-auto max-w-[398px] tv:bottom-24 overflow-hidden rounded-2xl border border-line bg-surface p-3 text-center shadow-2xl">
      <p className="flex items-center justify-center gap-2 font-serif text-lg font-bold"><Mic size={18} className="text-mastery" aria-hidden />À vous : récitez le verset</p>
      <span aria-hidden className="mt-2 block h-1.5 origin-left rounded-full bg-mastery" style={{ animation: `shrink ${duration}ms linear forwards` }} />
    </div>
  );
}
