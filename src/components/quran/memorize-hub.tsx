"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Clock3, Dumbbell, EyeOff } from "lucide-react";
import { useLearningStore } from "@/stores/use-learning-store";
import { summarizeReviews } from "@/features/srs/review-summary";

type SurahName = { n: number; name: string; verses: number };

// Everything that helps to retain: reviews due, exercises on a surah, and how to memorize in the reader.
export function MemorizeHub({ surahs }: { surahs: readonly SurahName[] }) {
  const router = useRouter();
  const hydrated = useLearningStore((state) => state.hydrated);
  const cards = useLearningStore((state) => state.learning.srsCards);
  const quran = useLearningStore((state) => state.learning.quran);
  const [now] = useState(() => new Date());
  const [chosen, setChosen] = useState(112);
  const { due } = summarizeReviews(Object.values(cards), now);
  const suggested = [...new Set([
    ...(quran.lastRead ? [quran.lastRead.surah] : []),
    ...quran.goals.flatMap((goal) => (goal.kind === "span" ? [goal.first] : [])),
    1, 112, 113, 114,
  ])].slice(0, 4);

  return (
    <div className="mt-6 grid gap-4">
      <Link href="/revisions" className="glass flex min-h-20 items-center gap-4 rounded-[1.35rem] px-5">
        <span className="grid size-11 shrink-0 place-items-center rounded-full bg-surface"><Clock3 size={21} aria-hidden /></span>
        <span className="min-w-0 flex-1"><strong className="block font-serif text-lg">Révisions</strong><span className="mt-1 block text-sm text-muted">{!hydrated ? "…" : due > 0 ? `${due} carte${due > 1 ? "s" : ""} à réviser maintenant` : "Vous êtes à jour"}</span></span>
        <ArrowRight aria-hidden />
      </Link>

      <section aria-labelledby="practice-title" className="glass rounded-[1.6rem] p-4">
        <h2 id="practice-title" className="flex items-center gap-2 font-serif text-xl font-bold"><Dumbbell size={20} className="text-mastery" aria-hidden />S’exercer sur une sourate</h2>
        <p className="mt-1 text-sm leading-6 text-muted">Trouver le verset suivant, remettre les mots dans l’ordre, reconnaître les règles de tajwid.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {suggested.map((n) => <Link key={n} href={`/coran/${n}/exercices`} className="btn-3d btn-soft inline-flex min-h-11 items-center rounded-xl px-3 text-sm font-semibold">{surahs[n - 1]?.name}</Link>)}
        </div>
        <form className="mt-3 flex gap-2" onSubmit={(event) => { event.preventDefault(); router.push(`/coran/${chosen}/exercices`); }}>
          <select aria-label="Choisir une sourate" value={chosen} onChange={(event) => setChosen(Number(event.target.value))} className="min-h-12 min-w-0 flex-1 rounded-xl border border-line bg-paper px-3 text-sm">
            {surahs.map((surah) => <option key={surah.n} value={surah.n}>{surah.n}. {surah.name}</option>)}
          </select>
          <button type="submit" className="btn-3d btn-primary min-h-12 rounded-xl px-4 font-semibold">Commencer</button>
        </form>
      </section>

      <section aria-labelledby="reader-tips" className="glass rounded-[1.6rem] p-4">
        <h2 id="reader-tips" className="flex items-center gap-2 font-serif text-xl font-bold"><EyeOff size={20} className="text-mastery" aria-hidden />Apprendre par cœur</h2>
        <ul className="mt-2 grid gap-1.5 text-sm leading-6 text-muted">
          <li>Dans le lecteur, le bouton 👁 masque un mot sur deux, puis tout le verset : récitez, puis touchez un mot pour le vérifier.</li>
          <li>« Réglages » → « Écouter → répéter » vous laisse un temps pour réciter après chaque verset.</li>
          <li>Répétez chaque verset 3, 5 ou 10 fois, et enregistrez-vous pour comparer.</li>
        </ul>
        {quran.lastRead && <Link href={`/coran/${quran.lastRead.surah}#v${quran.lastRead.verse}`} className="mt-3 inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-mastery">Reprendre {surahs[quran.lastRead.surah - 1]?.name}, verset {quran.lastRead.verse}<ArrowRight size={15} aria-hidden /></Link>}
      </section>
    </div>
  );
}
