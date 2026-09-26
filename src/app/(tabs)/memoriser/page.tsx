import raw from "../../../../public/data/quran/index.json";
import { quranIndexSchema } from "@/features/quran/data";
import { MemorizeHub } from "@/components/quran/memorize-hub";
import { PageIntro } from "@/components/ui/page-intro";

const surahs = quranIndexSchema.parse(raw).surahs.map(({ n, name, verses }) => ({ n, name, verses }));

export default function MemorizePage() {
  return (
    <div>
      <PageIntro
        eyebrow="Retenir"
        title="Mémoriser"
        description="Vos révisions, des exercices sur les sourates et les outils du lecteur pour apprendre par cœur."
        illustration="reviews"
        steps={[
          { title: "Révisez ce qui est dû", text: "Vos erreurs et les versets choisis reviennent juste avant l’oubli." },
          { title: "Exercez-vous sur une sourate", text: "Huit exercices tirés du texte : verset suivant, ordre des mots, tajwid." },
          { title: "Récitez de mémoire", text: "Masquez le texte dans le lecteur et récitez avant de vérifier." },
        ]}
      />
      <MemorizeHub surahs={surahs} />
    </div>
  );
}
