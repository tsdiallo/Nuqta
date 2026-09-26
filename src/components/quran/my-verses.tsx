"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Pencil, StickyNote, Trash2 } from "lucide-react";
import { useLearningStore } from "@/stores/use-learning-store";
import { Illustration } from "@/components/ui/illustration";
import type { VerseCollection } from "@/features/storage/types";

type SurahName = { n: number; name: string };

function VerseLinks({ label, verses, surahs }: { label: string; verses: readonly string[]; surahs: readonly SurahName[] }) {
  if (verses.length === 0) return <p className="mt-2 text-sm text-muted">Aucun verset pour l’instant.</p>;
  return (
    <ol aria-label={label} className="mt-1">
      {verses.map((key) => {
        const [surah, verse] = key.split(":").map(Number);
        return <li key={key}><Link href={`/coran/${surah}#v${verse}`} className="flex min-h-14 items-center justify-between border-b border-line py-2"><span><strong>{surahs[surah - 1]?.name}</strong> <span className="text-muted">· verset {verse}</span></span><ArrowRight size={18} aria-hidden /></Link></li>;
      })}
    </ol>
  );
}

function CollectionSection({ collection, surahs }: { collection: VerseCollection; surahs: readonly SurahName[] }) {
  const renameCollection = useLearningStore((state) => state.renameCollection);
  const deleteCollection = useLearningStore((state) => state.deleteCollection);
  const [renaming, setRenaming] = useState(false);
  const [name, setName] = useState(collection.name);
  const [confirming, setConfirming] = useState(false);
  return (
    <section aria-label={collection.name} className="mt-5">
      {renaming ? (
        <form className="flex gap-2" onSubmit={(event) => { event.preventDefault(); void renameCollection(collection.id, name).then(() => setRenaming(false)); }}>
          <input value={name} onChange={(event) => setName(event.target.value)} maxLength={60} aria-label="Nouveau nom de la collection" autoFocus className="min-h-11 min-w-0 flex-1 rounded-xl border border-line bg-paper px-3 text-sm outline-none focus:border-mastery" />
          <button type="submit" disabled={!name.trim()} className="btn-3d btn-primary min-h-11 rounded-xl px-3 text-sm font-semibold disabled:opacity-50">Renommer</button>
        </form>
      ) : (
        <div className="flex items-center gap-1">
          <h3 className="min-w-0 flex-1 truncate font-serif text-lg font-bold">{collection.name} <span className="text-sm font-normal text-muted">· {collection.verses.length}</span></h3>
          <button type="button" aria-label={`Renommer ${collection.name}`} onClick={() => setRenaming(true)} className="grid size-10 place-items-center rounded-full text-muted hover:bg-line/50"><Pencil size={16} aria-hidden /></button>
          {confirming
            ? <button type="button" onClick={() => void deleteCollection(collection.id)} className="min-h-10 rounded-xl bg-warning-soft px-3 text-sm font-semibold">Confirmer la suppression</button>
            : <button type="button" aria-label={`Supprimer ${collection.name}`} onClick={() => setConfirming(true)} className="grid size-10 place-items-center rounded-full text-muted hover:bg-line/50"><Trash2 size={16} aria-hidden /></button>}
        </div>
      )}
      <VerseLinks label={collection.name} verses={collection.verses} surahs={surahs} />
    </section>
  );
}

// Favourites, the learner's collections and notes, each leading back to its verse.
export function MyVerses({ surahs }: { surahs: readonly SurahName[] }) {
  const bookmarks = useLearningStore((state) => state.learning.quran.bookmarks);
  const collections = useLearningStore((state) => state.learning.quran.collections);
  const notes = useLearningStore((state) => state.learning.quran.notes);
  const noteEntries = Object.entries(notes).sort(([a], [b]) => a.localeCompare(b, "en", { numeric: true }));

  if (bookmarks.length === 0 && collections.length === 0 && noteEntries.length === 0) {
    return <div className="glass mt-4 flex flex-col items-center rounded-2xl p-6 text-center"><Illustration name="lantern" size={96} /><p className="mt-3 text-sm leading-6 text-muted">Touchez l’étoile d’un verset pour le mettre en favori, ou 📓 pour lui ajouter une note ou le ranger dans une collection.</p></div>;
  }
  return (
    <div className="mt-2">
      <section aria-label="Favoris" className="mt-3">
        <h3 className="font-serif text-lg font-bold">Favoris <span className="text-sm font-normal text-muted">· {bookmarks.length}</span></h3>
        <VerseLinks label="Favoris" verses={bookmarks} surahs={surahs} />
      </section>
      {collections.map((collection) => <CollectionSection key={collection.id} collection={collection} surahs={surahs} />)}
      {noteEntries.length > 0 && (
        <section aria-label="Mes notes" className="mt-5">
          <h3 className="font-serif text-lg font-bold">Mes notes <span className="text-sm font-normal text-muted">· {noteEntries.length}</span></h3>
          <ul className="mt-1">
            {noteEntries.map(([key, text]) => {
              const [verseKey, word] = key.split("#");
              const [surah, verse] = verseKey.split(":").map(Number);
              return (
                <li key={key}>
                  <Link href={`/coran/${surah}#v${verse}`} className="flex min-h-14 items-start gap-2 border-b border-line py-2">
                    <StickyNote size={16} className="mt-1 shrink-0 text-saffron" aria-hidden />
                    <span className="min-w-0 flex-1"><strong className="block text-sm">{surahs[surah - 1]?.name} · {verseKey}{word ? `, mot ${word}` : ""}</strong><span className="line-clamp-2 text-sm text-muted">{text}</span></span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}
