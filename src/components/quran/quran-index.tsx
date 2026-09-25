"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Search } from "lucide-react";
import { useLearningStore } from "@/stores/use-learning-store";
import type { QuranIndex } from "@/features/quran/data";

const TAB_LABEL = { surahs: "Sourates", juz: "Juz", bookmarks: "Favoris" } as const;

export function QuranIndexView({ index }: { index: QuranIndex }) {
  const [tab, setTab] = useState<"surahs" | "juz" | "bookmarks">("surahs");
  const [query, setQuery] = useState("");
  const hydrated = useLearningStore((state) => state.hydrated);
  const lastRead = useLearningStore((state) => state.learning.quran.lastRead);
  const bookmarks = useLearningStore((state) => state.learning.quran.bookmarks);
  const normalized = query.trim().toLocaleLowerCase("fr");
  const surahs = index.surahs.filter((surah) => !normalized || String(surah.n) === normalized || surah.name.toLocaleLowerCase("fr").includes(normalized) || surah.fr.toLocaleLowerCase("fr").includes(normalized) || surah.ar.includes(query.trim()));
  const lastSurah = lastRead && index.surahs[lastRead.surah - 1];

  return (
    <div>
      {hydrated && lastRead && lastSurah && (
        <Link href={`/coran/${lastRead.surah}#v${lastRead.verse}`} className="mt-6 flex min-h-20 items-center gap-4 rounded-[1.35rem] bg-ink px-5 text-paper">
          <span className="min-w-0 flex-1"><strong className="block font-serif text-lg">Reprendre la lecture</strong><span className="mt-1 block text-sm text-paper/75">{lastSurah.name} · verset {lastRead.verse}</span></span>
          <ArrowRight aria-hidden />
        </Link>
      )}
      <div role="tablist" aria-label="Parcourir le Coran" className="mt-6 grid grid-cols-3 rounded-xl border border-line bg-surface p-1">
        {(["surahs", "juz", "bookmarks"] as const).map((value) => (
          <button key={value} type="button" role="tab" aria-selected={tab === value} onClick={() => setTab(value)} className={`min-h-10 rounded-lg text-sm font-semibold ${tab === value ? "bg-ink text-paper" : "text-muted"}`}>{TAB_LABEL[value]}</button>
        ))}
      </div>
      {tab === "surahs" ? (
        <>
          <label className="mt-4 flex min-h-12 items-center gap-2 rounded-xl border border-line bg-surface px-3">
            <Search size={18} aria-hidden className="text-muted" />
            <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Nom ou numéro" aria-label="Chercher une sourate" className="min-w-0 flex-1 bg-transparent outline-none" />
          </label>
          <ol aria-label="Sourates" className="mt-2">
            {surahs.map((surah) => (
              <li key={surah.n}>
                <Link href={`/coran/${surah.n}`} className="flex min-h-16 items-center gap-3 border-b border-line py-2">
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-surface text-sm font-bold">{surah.n}</span>
                  <span className="min-w-0 flex-1"><strong className="block truncate">{surah.name}</strong><span className="block truncate text-xs text-muted">{surah.fr} · {surah.verses} versets · {surah.place === "makkah" ? "mecquoise" : "médinoise"}</span></span>
                  <span dir="rtl" lang="ar" className="font-arabic text-xl">{surah.ar}</span>
                </Link>
              </li>
            ))}
          </ol>
          {surahs.length === 0 && <p className="mt-4 text-sm text-muted">Aucune sourate ne correspond.</p>}
        </>
      ) : tab === "bookmarks" ? (
        bookmarks.length === 0
          ? <p className="mt-4 text-sm leading-6 text-muted">Touchez l’étoile d’un verset pour le retrouver ici.</p>
          : (
            <ol aria-label="Favoris" className="mt-2">
              {bookmarks.map((key) => {
                const [surah, verse] = key.split(":").map(Number);
                return <li key={key}><Link href={`/coran/${surah}#v${verse}`} className="flex min-h-14 items-center justify-between border-b border-line py-2"><span><strong>{index.surahs[surah - 1]?.name}</strong> <span className="text-muted">· verset {verse}</span></span><ArrowRight size={18} aria-hidden /></Link></li>;
              })}
            </ol>
          )
      ) : (
        <ol aria-label="Juz" className="mt-4 grid grid-cols-3 gap-2">
          {index.juz.map((part) => (
            <li key={part.juz}>
              <Link href={`/coran/${part.surah}#v${part.verse}`} className="flex min-h-16 flex-col items-center justify-center rounded-xl border border-line bg-surface text-center">
                <strong>Juz {part.juz}</strong><span className="text-xs text-muted">{index.surahs[part.surah - 1].name} {part.verse > 1 ? `· ${part.verse}` : ""}</span>
              </Link>
            </li>
          ))}
        </ol>
      )}
      <p className="mt-8 text-xs leading-5 text-muted">
        Texte : <a href="https://tanzil.net" className="underline">Tanzil Project</a> (Uthmani, reproduit à l’identique) · Traduction : Muhammad Hamidullah · Récitation : Mishary Rashid Alafasy (<a href="https://everyayah.com" className="underline">everyayah.com</a>) · Mot à mot : <a href="https://quran.com" className="underline">Quran.com</a>. Usage non commercial.
      </p>
    </div>
  );
}
