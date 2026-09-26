"use client";

import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import { useLearningStore } from "@/stores/use-learning-store";
import { RECITERS } from "@/features/quran/data";
import { FONT_SIZES, FONTS, verseTextClass } from "@/features/quran/display";
import { REPEATS, repeatLabel, SPEEDS } from "@/features/quran/recitation";
import { TRANSLATIONS, type TranslationId } from "@/features/quran/translations";

// The reader's settings in one sheet: who recites, how, and how the text looks.
// `preview` is a verse of the open surah, from the imported text.
export function ReaderSettings({ preview, onClose }: { preview: string; onClose(): void }) {
  const settings = useLearningStore((state) => state.learning.quran);
  const updateQuran = useLearningStore((state) => state.updateQuran);
  const closeButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeButton.current?.focus();
    const escape = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    document.addEventListener("keydown", escape);
    return () => document.removeEventListener("keydown", escape);
  }, [onClose]);

  // At least one translation stays chosen; the order follows the list, for a stable comparison.
  const toggleTranslation = (id: TranslationId) => {
    const chosen = settings.translations.includes(id) ? settings.translations.filter((other) => other !== id) : [...settings.translations, id];
    if (chosen.length > 0) void updateQuran({ translations: TRANSLATIONS.map((translation) => translation.id).filter((other) => chosen.includes(other)) });
  };

  const chip = (active: boolean) => `min-h-11 rounded-xl border px-3 text-sm font-semibold transition ${active ? "border-transparent bg-primary text-on-primary" : "border-line bg-surface hover:bg-line/40"}`;

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="reader-settings-title" className="fixed inset-0 z-[70] grid place-items-end bg-black/45 backdrop-blur-sm" onClick={onClose}>
      <div className="animate-rise max-h-[88dvh] w-full max-w-[430px] justify-self-center overflow-y-auto rounded-t-[1.8rem] border border-line bg-surface p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl" onClick={(event) => event.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h2 id="reader-settings-title" className="font-serif text-xl font-bold">Réglages de lecture</h2>
          <button ref={closeButton} type="button" aria-label="Fermer les réglages" onClick={onClose} className="grid size-10 place-items-center rounded-full hover:bg-line/50"><X size={20} aria-hidden /></button>
        </div>

        <fieldset className="mt-4">
          <legend className="text-sm font-semibold">Récitateur</legend>
          <div className="mt-2 grid gap-2">
            {RECITERS.map((reciter) => (
              <label key={reciter.id} className={`flex min-h-14 cursor-pointer items-center gap-3 rounded-xl border px-3 ${settings.reciter === reciter.id ? "border-mastery bg-mastery/10" : "border-line"}`}>
                <input type="radio" name="reciter" checked={settings.reciter === reciter.id} onChange={() => void updateQuran({ reciter: reciter.id })} className="size-5 accent-[var(--mastery)]" />
                <span><strong className="block text-sm">{reciter.name}</strong><span className={`text-xs ${settings.reciter === reciter.id ? "text-ink/80" : "text-muted"}`}>{reciter.note}</span></span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="mt-5">
          <legend className="text-sm font-semibold">Répéter chaque verset</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {REPEATS.map((repeat) => <button key={repeat} type="button" aria-pressed={settings.repeat === repeat} aria-label={repeat === 0 ? "Sans fin" : `${repeat} fois`} onClick={() => void updateQuran({ repeat })} className={chip(settings.repeat === repeat)}>{repeat === 1 ? "1 fois" : repeatLabel(repeat)}</button>)}
          </div>
        </fieldset>

        <fieldset className="mt-5">
          <legend className="text-sm font-semibold">Vitesse</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {SPEEDS.map((speed) => <button key={speed} type="button" aria-pressed={settings.speed === speed} onClick={() => void updateQuran({ speed })} className={chip(settings.speed === speed)}>{String(speed).replace(".", ",")}×</button>)}
          </div>
        </fieldset>

        <fieldset className="mt-5">
          <legend className="text-sm font-semibold">Taille du texte arabe</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {FONT_SIZES.map((size) => <button key={size.value} type="button" aria-pressed={settings.fontSize === size.value} onClick={() => void updateQuran({ fontSize: size.value })} className={chip(settings.fontSize === size.value)}>{size.label}</button>)}
          </div>
        </fieldset>

        <fieldset className="mt-5">
          <legend className="text-sm font-semibold">Police</legend>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {FONTS.map((font) => <button key={font.value} type="button" aria-pressed={settings.font === font.value} onClick={() => void updateQuran({ font: font.value })} className={`${chip(settings.font === font.value)} py-2 text-left`}><span className="block">{font.label}</span><span className={`block text-xs font-normal ${settings.font === font.value ? "text-on-primary/80" : "text-muted"}`}>{font.note}</span></button>)}
          </div>
          <p dir="rtl" lang="ar" aria-label="Aperçu du texte" className={`mt-3 rounded-xl bg-paper px-3 text-center ${verseTextClass(settings)}`}>{preview}</p>
        </fieldset>

        <fieldset className="mt-5">
          <legend className="text-sm font-semibold">Traductions françaises</legend>
          <p className="mt-1 text-xs leading-5 text-muted">Cochez-en plusieurs pour les comparer sous chaque verset. Textes reproduits sans modification.</p>
          <div className="mt-2 grid gap-2">
            {TRANSLATIONS.map((translation) => {
              const chosen = settings.translations.includes(translation.id);
              return (
                <label key={translation.id} className={`flex min-h-14 cursor-pointer items-center gap-3 rounded-xl border px-3 py-2 ${chosen ? "border-mastery bg-mastery/10" : "border-line"}`}>
                  <input type="checkbox" checked={chosen} disabled={chosen && settings.translations.length === 1} onChange={() => toggleTranslation(translation.id)} className="size-5 accent-[var(--mastery)]" />
                  <span><strong className="block text-sm">{translation.name}</strong><span className={`text-xs ${chosen ? "text-ink/80" : "text-muted"}`}>{translation.publisher} · version {translation.version}</span></span>
                </label>
              );
            })}
          </div>
        </fieldset>

        <fieldset className="mt-5 rounded-2xl border border-line p-3">
          <legend className="px-1 text-sm font-semibold">Écouter → répéter</legend>
          <label className="flex min-h-11 items-center justify-between gap-3 text-sm">
            <span>Me laisser répéter après chaque récitation</span>
            <input type="checkbox" role="switch" checked={settings.echo} onChange={(event) => void updateQuran({ echo: event.target.checked })} className="size-6 accent-[var(--mastery)]" />
          </label>
          {settings.echo && (
            <div className="mt-2">
              <p className="text-xs text-muted">Durée de la pause</p>
              <div className="mt-1.5 flex flex-wrap gap-2">
                {(["auto", 3000, 5000, 10000] as const).map((pause) => <button key={pause} type="button" aria-pressed={settings.echoPause === pause} onClick={() => void updateQuran({ echoPause: pause })} className={chip(settings.echoPause === pause)}>{pause === "auto" ? "Durée du verset" : `${pause / 1000} s`}</button>)}
              </div>
              <p className="mt-2 text-xs leading-5 text-muted">Le récitateur lit, vous répétez pendant la pause, puis il reprend. Combinez avec « Répéter chaque verset » pour réciter plusieurs fois.</p>
            </div>
          )}
        </fieldset>

        <div className="mt-5 grid gap-2 border-t border-line pt-4 text-sm">
          <label className="flex min-h-11 items-center justify-between gap-3"><span>Surligner le mot récité</span><input type="checkbox" role="switch" checked={settings.follow} onChange={(event) => void updateQuran({ follow: event.target.checked })} className="size-6 accent-[var(--mastery)]" /></label>
          <label className="flex min-h-11 items-center justify-between gap-3"><span>Afficher la traduction</span><input type="checkbox" role="switch" checked={settings.translation} onChange={(event) => void updateQuran({ translation: event.target.checked })} className="size-6 accent-[var(--mastery)]" /></label>
          <label className="flex min-h-11 items-center justify-between gap-3"><span>Couleurs du tajwid</span><input type="checkbox" role="switch" checked={settings.tajweed} onChange={(event) => void updateQuran({ tajweed: event.target.checked })} className="size-6 accent-[var(--mastery)]" /></label>
        </div>
      </div>
    </div>
  );
}
