import Link from "next/link";
import { notFound } from "next/navigation";
import raw from "../../../../../public/data/quran/index.json";
import { quranIndexSchema } from "@/features/quran/data";
import { QuranReader } from "@/components/quran/quran-reader";
import { SurahAudioDownload } from "@/components/quran/surah-audio-download";
import { FavoriteRecitationCard } from "@/components/quran/favorite-recitation";
import { BACK, FORWARD } from "@/components/navigation/page-transition";
import { ViewTransition } from "react";

const index = quranIndexSchema.parse(raw);

export function generateStaticParams() {
  return index.surahs.map((surah) => ({ sourate: String(surah.n) }));
}

export default async function SurahPage(props: PageProps<"/coran/[sourate]">) {
  const { sourate } = await props.params;
  const summary = index.surahs.find((surah) => String(surah.n) === sourate);
  if (!summary) notFound();
  const previous = index.surahs[summary.n - 2];
  const next = index.surahs[summary.n];
  return (
    <div>
      <Link href="/coran" transitionTypes={BACK} className="inline-flex min-h-12 items-center text-sm font-semibold">← Le Coran</Link>
      <header className="mt-3 flex items-end justify-between gap-3 border-b border-line pb-4">
        <div><p className="text-xs font-semibold uppercase tracking-[0.12em] text-saffron">Sourate {summary.n}</p><ViewTransition name={`surah-${summary.n}`} share="morph" default="none"><h1 className="mt-1 w-fit font-serif text-2xl font-bold">{summary.name}</h1></ViewTransition><p className="mt-1 text-sm text-muted">{summary.fr} · {summary.verses} versets</p></div>
        <span dir="rtl" lang="ar" className="font-arabic text-3xl">{summary.ar}</span>
      </header>
      <FavoriteRecitationCard surah={summary.n} />
      <SurahAudioDownload surah={summary.n} verseCount={summary.verses} />
      <QuranReader summary={summary} />
      <nav aria-label="Sourates voisines" className="mb-10 mt-6 flex justify-between gap-3 text-sm font-semibold">
        {previous ? <Link href={`/coran/${previous.n}`} transitionTypes={BACK} className="inline-flex min-h-12 items-center">← {previous.name}</Link> : <span />}
        {next && <Link href={`/coran/${next.n}`} transitionTypes={FORWARD} className="inline-flex min-h-12 items-center">{next.name} →</Link>}
      </nav>
    </div>
  );
}
