import raw from "../../../../public/data/curriculum_arabe.json";
import { parseCurriculum } from "@/features/curriculum/schema";
import { PathClient } from "@/features/progress/path-client";

export default function PathPage() {
  const curriculum = parseCurriculum(raw);
  return (
    <div>
      <header className="flex items-center justify-between"><span className="font-serif text-2xl font-bold">Nuqta</span><span className="text-xs font-semibold text-muted">{curriculum.niveaux.length} niveaux</span></header>
      <h1 className="mt-9 font-serif text-[1.75rem] font-bold leading-tight">Parcours d’apprentissage</h1>
      <p className="mt-2 text-[0.98rem] leading-6 text-muted">Apprenez pas à pas, à votre rythme.</p>
      <PathClient levels={curriculum.niveaux} />
    </div>
  );
}
