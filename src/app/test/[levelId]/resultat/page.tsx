import Link from "next/link";
import raw from "../../../../../public/data/curriculum_arabe.json";
import { parseCurriculum } from "@/features/curriculum/schema";

export function generateStaticParams() {
  return parseCurriculum(raw).niveaux.map((level) => ({ levelId: level.id }));
}

export default async function SavedResultPage(props: PageProps<"/test/[levelId]/resultat">) {
  const { levelId } = await props.params;
  return <main className="mx-auto min-h-dvh max-w-[430px] px-5 py-12"><h1 className="font-serif text-3xl font-bold">Résultat enregistré</h1><p className="mt-4 leading-6 text-muted">Votre meilleur résultat reste disponible localement dans votre progression.</p><Link href={`/parcours/${levelId}`} className="btn-3d btn-primary mt-8 inline-flex min-h-14 w-full items-center justify-center rounded-2xl bg-primary font-semibold text-on-primary">Retour au niveau</Link></main>;
}
