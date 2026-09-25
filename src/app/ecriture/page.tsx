import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import raw from "../../../public/data/curriculum_arabe.json";
import { parseCurriculum } from "@/features/curriculum/schema";
import { collectWritingItems } from "@/features/writing/items";
import { ProgressGate } from "@/components/navigation/progress-gate";
import { WritingPractice } from "@/components/writing/writing-practice";

const items = collectWritingItems(parseCurriculum(raw).niveaux);

export default function WritingPage() {
  return (
    <ProgressGate prerequisiteIds={[]}><main className="mx-auto min-h-dvh w-full max-w-[430px] bg-paper px-5 pt-5">
      <header className="flex items-center gap-3 border-b border-line pb-4"><Link href="/" aria-label="Retour à l’accueil" className="grid size-12 place-items-center rounded-full"><ArrowLeft /></Link><div><p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted">Écriture</p><h1 className="font-serif text-xl font-bold">Écrire en arabe</h1></div></header>
      <section className="mt-5"><WritingPractice items={items} /></section>
    </main></ProgressGate>
  );
}
