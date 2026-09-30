"use client";

import { useDeferredValue, useEffect, useMemo, useState, ViewTransition } from "react";
import Link from "next/link";
import { ArrowRight, Check, CornerDownRight, PenLine, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useLearningStore } from "@/stores/use-learning-store";
import { parseVerseReference, type QuranIndex } from "@/features/quran/data";
import { writingPath } from "@/features/quran/writing-path";
import { InfoTip } from "@/components/ui/info-tip";
import { MyVerses } from "./my-verses";
import { QuranGoals } from "./quran-goals";
import { TRANSLATIONS } from "@/features/quran/translations";
import { isArabicQuery, loadSearchIndex, normalizeArabicSearch, normalizeFrenchSearch, searchVerses, type SearchIndex } from "@/features/quran/search";
import { FORWARD } from "@/components/navigation/page-transition";

function WritingPathView({ index }: { index: QuranIndex }) {
  const written = useLearningStore((state) => state.learning.quran.written);
  const path = writingPath(index.surahs, written);
  const next = path.find((step) => !step.done);
  return (
    <div className="mt-4">
      <p className="text-sm leading-6 text-muted">Verset après verset : on écoute, on recopie, puis on écrit de mémoire. Comme à l’école coranique, Al-Fatiha d’abord, puis les sourates courtes de la fin. <InfoTip label="Écrire comme dans le mushaf"><span className="block">On écrit l’orthographe du mushaf (par exemple ٱلصَّلَوٰةَ). Les signes de lecture (pauses, petites lettres) ne comptent pas, les voyelles seulement si vous le demandez.</span><span className="mt-1 block">Un verset est compté quand il est écrit juste de mémoire.</span></InfoTip></p>
      {next && (
        <Link href={`/coran/${next.surah.n}/ecrire`} className="mt-4 flex min-h-20 items-center gap-4 rounded-[1.35rem] bg-primary px-5 text-on-primary">
          <PenLine size={22} aria-hidden />
          <span className="min-w-0 flex-1"><strong className="block font-serif text-lg">{next.written > 0 ? "Continuer" : "Commencer"}</strong><span className="mt-1 block text-sm text-on-primary/75">{next.surah.name} · {next.written}/{next.surah.verses} versets</span></span>
          <ArrowRight aria-hidden />
        </Link>
      )}
      <ol aria-label="Parcours d’écriture" className="mt-3">
        {path.map((step) => (
          <li key={step.surah.n}>
            <Link href={`/coran/${step.surah.n}/ecrire`} className="flex min-h-16 items-center gap-3 border-b border-line py-2">
              <span className={`grid size-10 shrink-0 place-items-center rounded-full text-sm font-bold ${step.done ? "bg-mastery text-white" : "bg-surface"}`}>{step.done ? <Check size={18} aria-label="terminée" /> : step.surah.n}</span>
              <span className="min-w-0 flex-1">
                <strong className="block truncate">{step.surah.name}</strong>
                <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-line/70"><span className="block h-full rounded-full bg-mastery" style={{ width: `${(step.written / step.surah.verses) * 100}%` }} /></span>
                <span className="mt-1 block text-xs text-muted">{step.written}/{step.surah.verses} versets écrits</span>
              </span>
              <span dir="rtl" lang="ar" className="font-arabic text-xl">{step.surah.ar}</span>
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}

const TAB_LABEL = { surahs: "Sourates", write: "Apprendre à écrire le Coran", mine: "Mes versets", goals: "Objectifs" } as const;
type Tab = keyof typeof TAB_LABEL;
const TAB_PARAM: Record<string, Tab> = { sourates: "surahs", ecrire: "write", "mes-versets": "mine", objectifs: "goals" };

export function QuranIndexView({ index }: { index: QuranIndex }) {
  const [tab, setTab] = useState<Tab>("surahs");
  const hydrated = useLearningStore((state) => state.hydrated);
  const lastRead = useLearningStore((state) => state.learning.quran.lastRead);
  const lastSurah = lastRead && index.surahs[lastRead.surah - 1];

  // Opens the tab named in the address (?onglet=objectifs), e.g. from the home page.
  useEffect(() => {
    const requested = TAB_PARAM[new URLSearchParams(window.location.search).get("onglet") ?? ""];
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the address is only readable once mounted
    if (requested) setTab(requested);
  }, []);

  return (
    <div>
      {hydrated && lastRead && lastSurah && (
        <Link href={`/coran/${lastRead.surah}#v${lastRead.verse}`} className="mt-6 flex min-h-20 items-center gap-4 rounded-[1.35rem] bg-primary px-5 text-on-primary">
          <span className="min-w-0 flex-1"><strong className="block font-serif text-lg">Reprendre la lecture</strong><span className="mt-1 block text-sm text-on-primary/75">{lastSurah.name} · verset {lastRead.verse}</span></span>
          <ArrowRight aria-hidden />
        </Link>
      )}
      <div role="tablist" aria-label="Parcourir le Coran" className="mt-6 grid grid-cols-2 gap-1 rounded-xl glass p-1">
        {(Object.keys(TAB_LABEL) as Tab[]).map((value) => (
          <button key={value} type="button" role="tab" aria-selected={tab === value} onClick={() => setTab(value)} className={`min-h-12 rounded-lg px-1 text-sm font-semibold leading-tight ${tab === value ? "bg-primary text-on-primary" : "text-muted"}`}>{TAB_LABEL[value]}</button>
        ))}
      </div>
      {tab === "surahs" && <SurahBrowser index={index} />}
      {tab === "write" && <WritingPathView index={index} />}
      {tab === "mine" && <MyVerses surahs={index.surahs} />}
      {tab === "goals" && <QuranGoals surahs={index.surahs} />}
      <p className="mt-8 text-xs leading-5 text-muted">
        Texte : <a href="https://tanzil.net" className="underline">Tanzil Project</a> (Uthmani, reproduit à l’identique) · Traductions, reproduites sans modification : Muhammad Hamidullah (Tanzil.net) ; {TRANSLATIONS.filter((translation) => translation.id !== "hamidullah").map((translation, position) => <span key={translation.id}>{position > 0 && " ; "}{translation.publisher.startsWith(translation.name) ? translation.publisher : `${translation.name}, ${translation.publisher}`}, version {translation.version} (<a href={translation.source} className="underline">source</a>)</span>)} · Recherche : texte <a href="https://tanzil.net" className="underline">Tanzil</a> « Simple Clean » (reproduit à l’identique) · Récitations : Alafasy, Al-Husary, Abdul Basit et Al-Minshawi (<a href="https://everyayah.com" className="underline">everyayah.com</a>) · Pages, juz et minutage des mots : Quran.com · Mot à mot : <a href="https://quran.com" className="underline">Quran.com</a>. Usage non commercial.
      </p>
    </div>
  );
}

type BrowseMode = "surah" | "juz" | "hizb" | "page";
const BROWSE_LABEL: Record<BrowseMode, string> = { surah: "Sourate", juz: "Juz", hizb: "Hizb", page: "Page" };

// Surahs with search, a « 2:255 » jump, and browsing by juz, hizb or page.
function SurahBrowser({ index }: { index: QuranIndex }) {
  const router = useRouter();
  const [mode, setMode] = useState<BrowseMode>("surah");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState("");
  const normalized = query.trim().toLocaleLowerCase("fr");
  const reference = parseVerseReference(query, index.surahs);
  const latin = normalizeFrenchSearch(query);
  const arabic = normalizeArabicSearch(query);
  const surahs = index.surahs.filter((surah) => !normalized || String(surah.n) === normalized || (latin.length > 0 && (normalizeFrenchSearch(surah.name).includes(latin) || normalizeFrenchSearch(surah.fr).includes(latin))) || (isArabicQuery(query) && normalizeArabicSearch(surah.ar).includes(arabic)));
  // Words (not a number or a reference) also search the verses themselves.
  const searchesVerses = !reference && !/^\d+$/.test(normalized) && (isArabicQuery(query) ? arabic.length >= 2 : latin.length >= 3);
  const pageStart = index.pages[Number(page) - 1];
  const verseLink = (start: { surah: number; verse: number }) => `/coran/${start.surah}#v${start.verse}`;
  const startLabel = (start: { surah: number; verse: number }) => `${index.surahs[start.surah - 1].name}${start.verse > 1 ? ` · ${start.verse}` : ""}`;

  return (
    <>
      <label className="mt-4 flex min-h-12 items-center gap-2 rounded-xl glass px-3">
        <Search size={18} aria-hidden className="text-muted" />
        <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && reference) router.push(verseLink(reference)); }} placeholder="Sourate, 2:255, mot arabe ou français" aria-label="Chercher une sourate ou un verset" className="min-w-0 flex-1 bg-transparent outline-none" />
      </label>
      {reference && (
        <Link href={verseLink(reference)} className="btn-3d btn-primary mt-3 flex min-h-14 items-center gap-3 rounded-2xl px-4">
          <CornerDownRight size={18} aria-hidden />
          <span className="flex-1"><strong className="block">Aller au verset {reference.surah}:{reference.verse}</strong><span className="text-xs text-on-primary/75">{index.surahs[reference.surah - 1].name}</span></span>
          <ArrowRight size={18} aria-hidden />
        </Link>
      )}
      {!normalized && (
        <div role="tablist" aria-label="Parcourir par" className="mt-3 grid grid-cols-4 gap-1 rounded-xl glass p-1">
          {(Object.keys(BROWSE_LABEL) as BrowseMode[]).map((value) => <button key={value} type="button" role="tab" aria-selected={mode === value} onClick={() => setMode(value)} className={`min-h-10 rounded-lg text-sm font-semibold ${mode === value ? "bg-primary text-on-primary" : "text-muted"}`}>{BROWSE_LABEL[value]}</button>)}
        </div>
      )}
      {normalized || mode === "surah" ? (
        <>
          {surahs.length > 0 && <ol aria-label="Sourates" className="mt-2">
            {surahs.map((surah) => (
              <li key={surah.n}>
                <Link href={`/coran/${surah.n}`} transitionTypes={FORWARD} className="reveal flex min-h-16 items-center gap-3 border-b border-line py-2">
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-surface text-sm font-bold">{surah.n}</span>
                  <span className="min-w-0 flex-1"><ViewTransition name={`surah-${surah.n}`} share="morph" default="none"><strong className="block w-fit max-w-full truncate">{surah.name}</strong></ViewTransition><span className="block truncate text-xs text-muted">{surah.fr} · {surah.verses} versets · {surah.place === "makkah" ? "mecquoise" : "médinoise"}</span></span>
                  <span dir="rtl" lang="ar" className="font-arabic text-xl">{surah.ar}</span>
                </Link>
              </li>
            ))}
          </ol>}
          {surahs.length === 0 && !reference && !searchesVerses && <p className="mt-4 text-sm text-muted">Aucune sourate ne correspond.</p>}
          {searchesVerses && <VerseSearchResults query={query} surahs={index.surahs} />}
        </>
      ) : mode === "page" ? (
        <form className="glass mt-4 rounded-2xl p-4" onSubmit={(event) => { event.preventDefault(); if (pageStart) router.push(verseLink(pageStart)); }}>
          <label htmlFor="quran-page" className="text-sm font-semibold">Aller à la page (1 à 604, mushaf de Médine)</label>
          <div className="mt-2 flex gap-2">
            <input id="quran-page" inputMode="numeric" value={page} onChange={(event) => setPage(event.target.value.replace(/\D/g, "").slice(0, 3))} placeholder="42" className="min-h-12 min-w-0 flex-1 rounded-xl border border-line bg-paper px-3 text-lg outline-none focus:border-mastery" />
            <button type="submit" disabled={!pageStart} className="btn-3d btn-primary min-h-12 rounded-xl px-4 font-semibold disabled:opacity-50">Ouvrir</button>
          </div>
          {pageStart && <p className="mt-2 text-sm text-muted">Commence à {startLabel(pageStart)}</p>}
        </form>
      ) : (
        <ol aria-label={mode === "juz" ? "Juz" : "Hizb"} className="mt-4 grid grid-cols-3 gap-2">
          {(mode === "juz" ? index.juz.map((part) => ({ n: part.juz, ...part })) : index.hizb.map((part) => ({ n: part.hizb, ...part }))).map((part) => (
            <li key={part.n}>
              <Link href={verseLink(part)} className="glass flex min-h-16 flex-col items-center justify-center rounded-xl px-1 text-center">
                <strong>{BROWSE_LABEL[mode]} {part.n}</strong><span className="line-clamp-1 text-xs text-muted">{startLabel(part)}</span>
              </Link>
            </li>
          ))}
        </ol>
      )}
    </>
  );
}

const PAGE = 20;

// Verses whose Arabic (with or without vowels) or French translation contains every word typed.
function VerseSearchResults({ query, surahs }: { query: string; surahs: QuranIndex["surahs"] }) {
  const deferred = useDeferredValue(query);
  const [index, setIndex] = useState<SearchIndex | null>(null);
  const [failed, setFailed] = useState(false);
  const [limit, setLimit] = useState({ query: deferred, count: PAGE });
  useEffect(() => {
    let active = true;
    loadSearchIndex().then((loaded) => { if (active) setIndex(loaded); }, () => { if (active) setFailed(true); });
    return () => { active = false; };
  }, []);
  const results = useMemo(() => (index ? searchVerses(index, deferred) : []), [index, deferred]);
  const count = limit.query === deferred ? limit.count : PAGE;
  const french = !isArabicQuery(deferred);

  return (
    <section aria-label="Versets trouvés" className="mt-6">
      <h2 className="font-serif text-lg font-bold">Dans les versets</h2>
      {failed ? <p className="mt-2 text-sm text-muted">La recherche dans les versets demande une connexion la première fois.</p>
        : !index ? <p className="mt-2 text-sm text-muted">Chargement de la recherche…</p>
        : (
          <>
            <p aria-live="polite" className="mt-1 text-sm text-muted">{results.length === 0 ? `Aucun verset ne contient « ${deferred.trim()} ».` : `${results.length} verset${results.length > 1 ? "s" : ""} ${french ? "(traduction Hamidullah)" : ""}`}</p>
            <ol aria-label="Résultats de la recherche" className="mt-1">
              {results.slice(0, count).map((result) => (
                <li key={`${result.surah}:${result.verse}`}>
                  <Link href={`/coran/${result.surah}#v${result.verse}`} className="block border-b border-line py-3">
                    <strong className="text-sm">{surahs[result.surah - 1]?.name} · {result.surah}:{result.verse}</strong>
                    <span dir="rtl" lang="ar" className={`mt-1 block font-arabic leading-9 ${french ? "text-lg text-ink/80" : "text-xl"}`}>{result.ar}</span>
                    <span lang="fr" className={`mt-1 block text-sm leading-6 ${french ? "text-ink/85" : "text-muted"}`}>{result.fr}</span>
                  </Link>
                </li>
              ))}
            </ol>
            {results.length > count && <button type="button" onClick={() => setLimit({ query: deferred, count: count + PAGE })} className="btn-3d btn-soft mt-3 min-h-12 w-full rounded-xl font-semibold">Afficher plus ({results.length - count} restants)</button>}
          </>
        )}
    </section>
  );
}
