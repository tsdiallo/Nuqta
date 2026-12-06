import raw from "../../../../public/data/quran/index.json";
import { quranIndexSchema } from "@/features/quran/data";
import { QuranIndexView } from "@/components/quran/quran-index";
import { PageIntro } from "@/components/ui/page-intro";
import Link from "next/link";
import { Heart } from "lucide-react";
import { FAVORITE_RECITATIONS } from "@/features/quran/favorites";
import { FORWARD } from "@/components/navigation/page-transition";

const index = quranIndexSchema.parse(raw);

export default function QuranPage() {
  return (
    <div>
      <PageIntro
        eyebrow="Lire, écouter, répéter"
        title="Le Coran"
        description="Les 114 sourates, verset par verset, avec la récitation de quatre grands récitateurs, trois traductions françaises à comparer et les couleurs du tajwid. Touchez un mot pour l’entendre seul."
        illustration="mushaf"
        steps={[
          { title: "Choisissez un passage", text: "Par sourate, juz, hizb ou page, ou tapez directement un verset comme 2:255." },
          { title: "Écoutez et suivez", text: "Choisissez le récitateur, la vitesse et le nombre de répétitions dans « Réglages ». La récitation continue même écran verrouillé." },
          { title: "Apprenez à l’écrire", text: "L’onglet « Apprendre à écrire le Coran » vous fait recopier puis écrire chaque verset de mémoire." },
          { title: "Organisez et fixez-vous un cap", text: "Notes, collections et favoris dans « Mes versets » ; un rythme à tenir dans « Objectifs »." },
        ]}
      />
      <section aria-label="Mes coups de cœur" className="mt-5">
        <h2 className="flex items-center gap-1.5 text-sm font-semibold"><Heart size={15} fill="currentColor" className="text-saffron" aria-hidden />Mes coups de cœur</h2>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {FAVORITE_RECITATIONS.map((favorite) => {
            const surah = index.surahs[favorite.surah - 1];
            return (
              <Link key={favorite.surah} href={`/coran/${favorite.surah}#coup-de-coeur`} transitionTypes={FORWARD} className="glass flex min-h-16 flex-col justify-center rounded-2xl px-3 py-2">
                <strong className="font-serif">{surah.name}</strong>
                <span className="text-xs text-muted">{favorite.reciter} · {favorite.duration}</span>
              </Link>
            );
          })}
        </div>
      </section>
      <QuranIndexView index={index} />
    </div>
  );
}
