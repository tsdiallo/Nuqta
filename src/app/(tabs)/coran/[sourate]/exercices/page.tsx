import Link from "next/link";
import { notFound } from "next/navigation";
import raw from "../../../../../../public/data/quran/index.json";
import { quranIndexSchema } from "@/features/quran/data";
import { QuranPractice } from "@/components/quran/quran-practice";
import { BACK } from "@/components/navigation/page-transition";

const index = quranIndexSchema.parse(raw);

export function generateStaticParams() {
  return index.surahs.map((surah) => ({ sourate: String(surah.n) }));
}

export default async function SurahExercisesPage(props: PageProps<"/coran/[sourate]/exercices">) {
  const { sourate } = await props.params;
  const summary = index.surahs.find((surah) => String(surah.n) === sourate);
  if (!summary) notFound();
  return (
    <div>
      <Link href="/memoriser" transitionTypes={BACK} className="inline-flex min-h-12 items-center text-sm font-semibold">← Mémoriser</Link>
      <header className="mt-3 flex items-end justify-between gap-3 border-b border-line pb-4">
        <div><p className="text-xs font-semibold uppercase tracking-[0.12em] text-saffron">S’exercer</p><h1 className="mt-1 font-serif text-2xl font-bold">{summary.name}</h1><p className="mt-1 text-sm text-muted">{summary.fr} · {summary.verses} versets</p></div>
        <span dir="rtl" lang="ar" className="font-arabic text-3xl">{summary.ar}</span>
      </header>
      <QuranPractice summary={summary} />
    </div>
  );
}
