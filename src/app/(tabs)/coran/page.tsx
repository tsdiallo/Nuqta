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
        description="Les 114 sourates, verset par verset, avec la récitation de Mishary Alafasy, la traduction de Hamidullah et les couleurs du tajwid. Touchez un mot pour l’entendre seul."
        illustration="mushaf"
        steps={[
          { title: "Choisissez une sourate", text: "Cherchez-la par son nom ou son numéro, ou reprenez là où vous vous étiez arrêté." },
          { title: "Écoutez et suivez", text: "La récitation surligne le verset en cours ; elle continue même écran verrouillé." },
          { title: "Apprenez à l’écrire", text: "L’onglet « Apprendre à écrire le Coran » vous fait recopier puis écrire chaque verset de mémoire." },
        ]}
      />
      <QuranIndexView index={index} />
    </div>
  );
}
