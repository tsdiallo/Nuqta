"use client";

import { useState } from "react";
import { Download, RotateCcw, X } from "lucide-react";

export function DataControls({ onExport, onReset }: { onExport(): void; onReset(): void | Promise<void> }) {
  const [confirming, setConfirming] = useState(false);
  return (
    <section className="mt-9 border-t border-line pt-7">
      <h2 className="font-serif text-xl font-bold">Mes données</h2>
      <p className="mt-2 text-sm leading-6 text-muted">Votre progression reste sur cet appareil. Vous pouvez l’exporter ou repartir de zéro.</p>
      <div className="mt-5 grid gap-3">
        <button type="button" onClick={onExport} className="flex min-h-14 items-center gap-3 rounded-2xl border border-line bg-surface px-4 font-semibold"><Download size={20} />Exporter ma progression</button>
        <button type="button" onClick={() => setConfirming(true)} className="flex min-h-14 items-center gap-3 rounded-2xl border border-[#C4685B]/40 bg-surface px-4 font-semibold text-[#9F473C]"><RotateCcw size={20} />Réinitialiser mes données</button>
      </div>
      {confirming && <div role="dialog" aria-modal="true" aria-labelledby="reset-title" className="fixed inset-0 z-50 grid place-items-end bg-ink/35 p-3 sm:place-items-center"><div className="w-full max-w-[400px] rounded-[1.5rem] bg-surface p-6 shadow-2xl"><div className="flex items-start justify-between gap-4"><div><h3 id="reset-title" className="font-serif text-xl font-bold">Tout recommencer ?</h3><p className="mt-2 text-sm leading-6 text-muted">Les leçons, tests, cartes de révision et préférences seront supprimés de cet appareil.</p></div><button type="button" aria-label="Fermer" onClick={() => setConfirming(false)} className="grid size-12 shrink-0 place-items-center rounded-full"><X size={20} /></button></div><div className="mt-6 grid gap-3"><button type="button" onClick={async () => { await onReset(); setConfirming(false); }} className="min-h-14 rounded-2xl bg-[#A84E42] font-semibold text-white">Tout effacer</button><button type="button" onClick={() => setConfirming(false)} className="min-h-14 rounded-2xl border border-line font-semibold">Annuler</button></div></div></div>}
    </section>
  );
}
