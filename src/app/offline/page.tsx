import Link from "next/link";
import { CloudOff } from "lucide-react";

export default function OfflinePage() {
  return <main className="mx-auto grid min-h-dvh max-w-[430px] place-items-center bg-paper px-7 text-center"><div><CloudOff className="mx-auto" size={48} /><h1 className="mt-6 font-serif text-3xl font-bold">Vous êtes hors ligne</h1><p className="mt-3 leading-6 text-muted">Les niveaux déjà ouverts restent disponibles. Reconnectez-vous une fois pour télécharger les nouvelles pages.</p><Link href="/" className="btn-3d btn-primary mt-8 inline-flex min-h-14 w-full items-center justify-center rounded-2xl bg-primary font-semibold text-on-primary">Retour à l’accueil</Link></div></main>;
}
