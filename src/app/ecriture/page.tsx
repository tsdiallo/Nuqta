import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import raw from "../../../public/data/curriculum_arabe.json";
import { parseCurriculum } from "@/features/curriculum/schema";
import { collectWritingItems } from "@/features/writing/items";
import { ProgressGate } from "@/components/navigation/progress-gate";
import { WritingPractice } from "@/components/writing/writing-practice";
import { Illustration } from "@/components/ui/illustration";
import { InfoTip } from "@/components/ui/info-tip";

const items = collectWritingItems(parseCurriculum(raw).niveaux);

export default function WritingPage() {
  return (
    <ProgressGate prerequisiteIds={[]}><main className="mx-auto min-h-dvh w-full max-w-[430px] px-5 pt-5">
      <header className="flex items-center gap-3 border-b border-line pb-4"><Link href="/" aria-label="Retour à l’accueil" className="grid size-12 place-items-center rounded-full"><ArrowLeft /></Link><div className="min-w-0 flex-1"><p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted">Écriture</p><h1 className="font-serif text-xl font-bold">Écrire en arabe</h1></div><InfoTip label="Comment ça marche ?"><span className="block">Chaque session reprend 4 mots déjà étudiés : vous les <strong>recopiez</strong>, puis vous les écrivez <strong>sous la dictée</strong>.</span><span className="mt-1 block">Tapez avec le clavier Nuqta ou celui de votre téléphone. « Voyelles exigées » compte aussi les signes (fatha, kasra…).</span><span className="mt-1 block">Une lettre en pointillé est oubliée, une lettre barrée est en trop. Chaque mot juste rapporte 10 XP.</span></InfoTip><Illustration name="writing" size={56} float={false} /></header>
      <section className="mt-5"><WritingPractice items={items} /></section>
    </main></ProgressGate>
  );
}
