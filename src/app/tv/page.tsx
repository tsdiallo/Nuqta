"use client";

import { useEffect } from "react";
import Link from "next/link";

// nuqta-arabe.vercel.app/tv: a short address to type on the TV with the remote. It turns
// « Affichage TV » on for this screen and opens the home page (the boot script reads « ?tv=1 »).
export default function TvPage() {
  useEffect(() => { location.replace("/?tv=1"); }, []);
  return (
    <main className="mx-auto max-w-[430px] p-8">
      <h1 className="font-serif text-3xl font-bold">Affichage TV</h1>
      <p className="mt-3 text-muted">Ouverture de Nuqta en grand écran…</p>
      <Link href="/?tv=1" className="btn-3d btn-primary mt-6 inline-flex min-h-14 items-center rounded-2xl px-5 font-semibold">Ouvrir Nuqta</Link>
    </main>
  );
}
