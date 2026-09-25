import raw from "../../../../public/data/quran/index.json";
import { quranIndexSchema } from "@/features/quran/data";
import { QuranIndexView } from "@/components/quran/quran-index";

const index = quranIndexSchema.parse(raw);

export default function QuranPage() {
  return <div><p className="text-xs font-semibold uppercase tracking-[0.12em] text-saffron">Lire, écouter, répéter</p><h1 className="mt-2 font-serif text-3xl font-bold">Le Coran</h1><p className="mt-2 text-sm leading-6 text-muted">Verset par verset avec la récitation, et mot par mot en touchant un mot.</p><QuranIndexView index={index} /></div>;
}
