"use client";

import { useState, useSyncExternalStore } from "react";
import { ExternalLink, Heart, Play, WifiOff, X } from "lucide-react";
import { IS_MOBILE_APP } from "@/features/platform";
import { favoriteForSurah, youtubeEmbedUrl, youtubeWatchUrl, type FavoriteRecitation } from "@/features/quran/favorites";

const subscribe = (onChange: () => void) => {
  window.addEventListener("online", onChange);
  window.addEventListener("offline", onChange);
  return () => { window.removeEventListener("online", onChange); window.removeEventListener("offline", onChange); };
};
const useOnline = () => useSyncExternalStore(subscribe, () => navigator.onLine, () => true);

// « Mon coup de cœur »: the whole surah by a reciter the learner loves, in a small window of its
// own, apart from the verse-by-verse reader. It plays from the reciter's official channel, so it
// needs a connection; offline, his official Spotify keeps it on the phone.
export function FavoriteRecitationCard({ surah }: { surah: number }) {
  const favorite = favoriteForSurah(surah);
  const online = useOnline();
  const [open, setOpen] = useState(false);
  if (!favorite) return null;

  return (
    <section id="coup-de-coeur" aria-label="Mon coup de cœur" className="glass mt-4 rounded-2xl p-4">
      <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.12em] text-[var(--saffron-ink)]"><Heart size={14} fill="currentColor" aria-hidden />Mon coup de cœur</p>
      <p className="mt-1 font-serif text-lg font-bold">{favorite.reciter}</p>
      <p className="text-sm text-muted">La sourate entière, d’un seul tenant · {favorite.duration}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {online
          ? IS_MOBILE_APP
            ? <a href={youtubeWatchUrl(favorite.youtubeId)} target="_blank" rel="noopener noreferrer" className="btn-3d btn-primary inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-semibold"><Play size={17} aria-hidden />Écouter sur YouTube</a>
            : <button type="button" aria-expanded={open} onClick={() => setOpen(true)} className="btn-3d btn-primary inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-semibold"><Play size={17} aria-hidden />Écouter la sourate entière</button>
          : <p className="flex w-full items-center gap-2 rounded-xl bg-warning-soft p-3 text-sm"><WifiOff size={17} className="shrink-0" aria-hidden />Hors connexion, cette récitation ne se lit pas ici : écoutez-la dans Spotify si vous l’y avez téléchargée.</p>}
        <a href={favorite.spotifyUrl} target="_blank" rel="noopener noreferrer" className="btn-3d btn-soft inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-semibold"><ExternalLink size={16} aria-hidden />{favorite.spotifyLabel}</a>
      </div>
      <p className="mt-2 text-xs leading-5 text-muted">Hors ligne : téléchargez-la dans l’application Spotify. Pour suivre verset par verset, gardez le lecteur ci-dessous.</p>
      {open && online && <MiniPlayer favorite={favorite} onClose={() => setOpen(false)} />}
    </section>
  );
}

// A small floating window, above the recitation bar, that stays while the learner scrolls
// (on a TV, in the bottom right corner, like a picture in picture).
function MiniPlayer({ favorite, onClose }: { favorite: FavoriteRecitation; onClose(): void }) {
  return (
    <div role="dialog" aria-label={`${favorite.reciter}, sourate entière`} className="animate-rise fixed inset-x-3 bottom-[calc(10rem+env(safe-area-inset-bottom))] z-50 mx-auto max-w-[406px] overflow-hidden tv:inset-x-auto tv:right-6 tv:bottom-24 tv:w-[440px] tv:max-w-none rounded-2xl border border-line bg-surface shadow-2xl">
      <div className="flex items-center justify-between gap-2 px-3 py-2">
        <p className="min-w-0 truncate text-sm font-semibold"><Heart size={14} fill="currentColor" className="mr-1 inline text-saffron" aria-hidden />{favorite.reciter}</p>
        <button type="button" aria-label="Fermer le lecteur" onClick={onClose} className="grid size-10 shrink-0 place-items-center rounded-full hover:bg-line/50"><X size={18} aria-hidden /></button>
      </div>
      <iframe
        src={youtubeEmbedUrl(favorite.youtubeId)}
        title={`${favorite.title} — ${favorite.reciter}`}
        allow="autoplay; encrypted-media; picture-in-picture"
        referrerPolicy="strict-origin-when-cross-origin"
        loading="lazy"
        className="aspect-video w-full"
      />
      <a href={youtubeWatchUrl(favorite.youtubeId)} target="_blank" rel="noopener noreferrer" className="block px-3 py-2 text-xs font-semibold text-muted">Sur la chaîne officielle d’{favorite.reciter} ↗</a>
    </div>
  );
}
