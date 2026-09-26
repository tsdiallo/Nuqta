import raw from "../../../../public/data/quran/index.json";
import { quranIndexSchema } from "@/features/quran/data";
import { QuranIndexView } from "@/components/quran/quran-index";
import { PageIntro } from "@/components/ui/page-intro";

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
      <QuranIndexView index={index} />
    </div>
  );
}
