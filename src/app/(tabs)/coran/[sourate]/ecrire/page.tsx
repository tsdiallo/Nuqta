import Link from "next/link";
import { notFound } from "next/navigation";
import raw from "../../../../../../public/data/quran/index.json";
import { quranIndexSchema } from "@/features/quran/data";
import { WRITING_ORDER } from "@/features/quran/writing-path";
import { GuidedWriting } from "@/components/quran/guided-writing";
import { BACK } from "@/components/navigation/page-transition";

const index = quranIndexSchema.parse(raw);

export function generateStaticParams() {
  return index.surahs.map((surah) => ({ sourate: String(surah.n) }));
}

export default async function WriteSurahPage(props: PageProps<"/coran/[sourate]/ecrire">) {
  const { sourate } = await props.params;
  const summary = index.surahs.find((surah) => String(surah.n) === sourate);
  if (!summary) notFound();
  const position = WRITING_ORDER.indexOf(summary.n);
  const nextNumber = WRITING_ORDER[position + 1];
  const next = nextNumber ? index.surahs[nextNumber - 1] : undefined;
  return (
    <div>
      <Link href="/coran" transitionTypes={BACK} className="inline-flex min-h-12 items-center text-sm font-semibold">← Le Coran</Link>
      <header className="mt-3 flex items-end justify-between gap-3 border-b border-line pb-4">
        <div><p className="text-xs font-semibold uppercase tracking-[0.12em] text-saffron">Apprendre à écrire le Coran</p><h1 className="mt-1 font-serif text-2xl font-bold">{summary.name}</h1><p className="mt-1 text-sm text-muted">{summary.fr} · {summary.verses} versets</p></div>
        <span dir="rtl" lang="ar" className="font-arabic text-3xl">{summary.ar}</span>
      </header>
      <GuidedWriting summary={summary} next={next} />
    </div>
  );
}
