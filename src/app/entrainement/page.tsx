import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import raw from "../../../public/data/curriculum_arabe.json";
import { buildCurriculumIndex } from "@/features/curriculum/indexer";
import { parseCurriculum } from "@/features/curriculum/schema";
import { ProgressGate } from "@/components/navigation/progress-gate";
import { PracticeClient } from "@/components/practice/practice-client";

const { letterEntries } = buildCurriculumIndex(parseCurriculum(raw));

export default function PracticePage() {
  return (
    <ProgressGate prerequisiteIds={[]}><main className="mx-auto min-h-dvh w-full max-w-[430px] bg-paper px-5 pb-32 pt-5">
      <header className="flex items-center gap-3 border-b border-line pb-4"><Link href="/" aria-label="Retour à l’accueil" className="grid size-12 place-items-center rounded-full"><ArrowLeft /></Link><div><p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted">Entraînement</p><h1 className="font-serif text-xl font-bold">Vos lettres à renforcer</h1></div></header>
      <section className="mt-6"><PracticeClient letters={letterEntries} /></section>
    </main></ProgressGate>
  );
}
