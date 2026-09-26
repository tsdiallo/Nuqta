import raw from "../../../../public/data/curriculum_arabe.json";
import { parseCurriculum } from "@/features/curriculum/schema";
import { PathClient } from "@/features/progress/path-client";
import { PageIntro } from "@/components/ui/page-intro";
import quranRaw from "../../../../public/data/quran/index.json";
import { quranIndexSchema } from "@/features/quran/data";
import { ReadingLevels } from "@/components/quran/reading-levels";

const surahs = quranIndexSchema.parse(quranRaw).surahs.map(({ n, name, ar, verses }) => ({ n, name, ar, verses }));

export default function PathPage() {
  const curriculum = parseCurriculum(raw);
  return (
    <div>
      <PageIntro
        eyebrow={`${curriculum.niveaux.length} niveaux`}
        title="Parcours d’apprentissage"
        description="Apprenez pas à pas, à votre rythme : l’alphabet, les voyelles, puis de vrais mots. Chaque niveau s’ouvre quand le précédent est validé."
        illustration="path"
        steps={[
          { title: "Suivez les leçons dans l’ordre", text: "Chaque leçon fait découvrir, écouter, tracer et reconnaître quelques lettres." },
          { title: "Passez le test du niveau", text: "Avec 80 % de bonnes réponses, vous gagnez une couronne et le niveau suivant s’ouvre." },
          { title: "Revenez chaque jour", text: "5 à 10 minutes suffisent : la série et les révisions font le reste." },
        ]}
      />
      <PathClient levels={curriculum.niveaux} />
      <ReadingLevels surahs={surahs} />
    </div>
  );
}
