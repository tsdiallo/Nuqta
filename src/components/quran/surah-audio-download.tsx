"use client";

import { useEffect, useRef, useState } from "react";
import { CheckCircle2, Download, Trash2, X } from "lucide-react";
import { useLearningStore } from "@/stores/use-learning-store";
import { reciterById } from "@/features/quran/data";
import { timingsPath } from "@/features/quran/timings";
import { AUDIO_CACHE, canStoreAudio, countStoredVerses, deleteSurahAudio, downloadSurahAudio, notifyAudioChanged } from "@/features/quran/audio-cache";

type Status = { kind: "unknown" } | { kind: "idle"; stored: number } | { kind: "downloading"; stored: number } | { kind: "done" } | { kind: "error"; stored: number };

// Keeps a surah's recitation on the device, so it plays without a connection.
export function SurahAudioDownload({ surah, verseCount }: { surah: number; verseCount: number }) {
  const reciter = useLearningStore((state) => state.learning.quran.reciter);
  const reciterName = reciterById(reciter).name;
  const [status, setStatus] = useState<Status>({ kind: "unknown" });
  const controller = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!canStoreAudio()) return;
    let active = true;
    void caches.open(AUDIO_CACHE).then((cache) => countStoredVerses(surah, verseCount, cache, reciter)).then((stored) => {
      if (active) setStatus(stored === verseCount ? { kind: "done" } : { kind: "idle", stored });
    });
    return () => { active = false; controller.current?.abort(); };
  }, [surah, verseCount, reciter]);

  async function download() {
    controller.current = new AbortController();
    setStatus({ kind: "downloading", stored: 0 });
    try {
      // Asks the browser not to evict the downloads when space runs low.
      void navigator.storage?.persist?.();
      const cache = await caches.open(AUDIO_CACHE);
      const stored = await downloadSurahAudio(surah, verseCount, { cache, reciter, signal: controller.current.signal, onProgress: (count) => setStatus({ kind: "downloading", stored: count }) });
      setStatus(stored === verseCount ? { kind: "done" } : { kind: "idle", stored });
      void notifyAudioChanged();
      // The word timings too, kept by the service worker, so the recited word lights up offline.
      void fetch(timingsPath(reciter, surah)).catch(() => {});
    } catch {
      void notifyAudioChanged();
      const cache = await caches.open(AUDIO_CACHE);
      const stored = await countStoredVerses(surah, verseCount, cache, reciter);
      setStatus(controller.current?.signal.aborted ? { kind: "idle", stored } : { kind: "error", stored });
    }
  }

  async function remove() {
    await deleteSurahAudio(surah, verseCount, await caches.open(AUDIO_CACHE), reciter);
    void notifyAudioChanged();
    setStatus({ kind: "idle", stored: 0 });
  }

  if (status.kind === "unknown") return null;
  const box = "mt-4 flex min-h-14 items-center gap-3 rounded-2xl glass px-4 text-sm";
  if (status.kind === "done") return (
    <div className={box}>
      <CheckCircle2 size={20} className="text-mastery" aria-hidden />
      <span className="flex-1"><strong className="block">Récitation disponible hors ligne</strong><span className="text-xs text-muted">{reciterName}</span></span>
      <button type="button" onClick={() => void remove()} aria-label="Supprimer la récitation téléchargée" className="grid size-10 place-items-center rounded-xl text-muted"><Trash2 size={18} aria-hidden /></button>
    </div>
  );
  if (status.kind === "downloading") return (
    <div className={box}>
      <div className="min-w-0 flex-1">
        <p className="font-semibold">Téléchargement… {status.stored}/{verseCount} versets</p>
        <div role="progressbar" aria-label="Téléchargement de la récitation" aria-valuemin={0} aria-valuemax={verseCount} aria-valuenow={status.stored} className="mt-2 h-1.5 overflow-hidden rounded-full bg-line/70"><div className="h-full rounded-full bg-mastery" style={{ width: `${(status.stored / verseCount) * 100}%` }} /></div>
      </div>
      <button type="button" onClick={() => controller.current?.abort()} aria-label="Annuler le téléchargement" className="grid size-10 place-items-center rounded-xl text-muted"><X size={18} aria-hidden /></button>
    </div>
  );
  return (
    <button type="button" onClick={() => void download()} className={`${box} w-full text-left`}>
      <Download size={20} aria-hidden />
      <span className="flex-1"><strong className="block">Télécharger la récitation</strong><span className="text-xs text-muted">{status.kind === "error" ? "Le téléchargement s’est interrompu : réessayez en ligne." : status.stored > 0 ? `${status.stored}/${verseCount} versets déjà sur l’appareil` : `${verseCount} versets de ${reciterName}, pour écouter sans connexion`}</span></span>
    </button>
  );
}
