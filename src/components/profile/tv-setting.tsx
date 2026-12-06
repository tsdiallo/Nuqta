"use client";

import { useSyncExternalStore } from "react";
import { Tv } from "lucide-react";
import { readTvSetting, writeTvSetting, type TvSetting } from "@/features/tv";

const OPTIONS: readonly { value: TvSetting; label: string }[] = [
  { value: "auto", label: "Auto" },
  { value: "on", label: "Activé" },
  { value: "off", label: "Désactivé" },
];

const noop = () => () => {};

// « Affichage TV »: kept on this device only (each screen has its own), applied by reloading
// the page, since the boot script lays the page out before it is drawn.
export function TvSettingPicker() {
  const setting = useSyncExternalStore(noop, () => readTvSetting(), () => "auto" as TvSetting);
  function choose(value: TvSetting) {
    writeTvSetting(value);
    location.reload();
  }
  return (
    <section aria-labelledby="tv-setting" className="glass mt-5 rounded-2xl p-4">
      <h2 id="tv-setting" className="flex items-center gap-2 text-sm font-semibold"><Tv size={17} aria-hidden />Affichage TV</h2>
      <div className="mt-2 grid grid-cols-3 gap-2">
        {OPTIONS.map(({ value, label }) => (
          <button key={value} type="button" aria-pressed={setting === value} onClick={() => choose(value)} className={`min-h-12 rounded-xl border text-sm font-semibold ${setting === value ? "border-ink bg-paper" : "border-line"}`}>{label}</button>
        ))}
      </div>
      <p className="mt-2 text-xs leading-5 text-muted">Grand écran et navigation à la télécommande (flèches, OK, Retour). « Auto » l’active sur les téléviseurs. Raccourci à taper sur la TV : nuqta-arabe.vercel.app/tv</p>
    </section>
  );
}
