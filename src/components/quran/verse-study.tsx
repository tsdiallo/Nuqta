"use client";

import { useState } from "react";
import { FolderPlus, StickyNote, Trash2 } from "lucide-react";
import { useLearningStore } from "@/stores/use-learning-store";

const noteKeyOf = (verseKey: string, word: number) => (word === 0 ? verseKey : `${verseKey}#${word}`);

// The learner's own notes on a verse and its words, shown under the verse.
export function VerseNotes({ verseKey, words }: { verseKey: string; words: readonly string[] }) {
  const notes = useLearningStore((state) => state.learning.quran.notes);
  const entries = [0, ...words.map((_, index) => index + 1)].flatMap((word) => {
    const text = notes[noteKeyOf(verseKey, word)];
    return text ? [{ word, text }] : [];
  });
  if (entries.length === 0) return null;
  return (
    <div className="mt-3 grid gap-1.5">
      {entries.map(({ word, text }) => (
        <p key={word} className="flex gap-2 rounded-xl bg-saffron/10 px-3 py-2 text-sm leading-6">
          <StickyNote size={15} className="mt-1 shrink-0 text-saffron" aria-hidden />
          <span className="min-w-0 whitespace-pre-line"><span className="sr-only">Ma note{word > 0 ? ` sur le mot ${word}` : ""} : </span>{word > 0 && <span aria-hidden dir="rtl" lang="ar" className="font-arabic font-semibold">{words[word - 1]} · </span>}{text}</span>
        </p>
      ))}
    </div>
  );
}

// A note on the verse or one of its words, and the collections the verse belongs to.
export function VerseStudy({ verseKey, verse, words, onClose }: { verseKey: string; verse: number; words: readonly string[]; onClose(): void }) {
  const notes = useLearningStore((state) => state.learning.quran.notes);
  const bookmarks = useLearningStore((state) => state.learning.quran.bookmarks);
  const collections = useLearningStore((state) => state.learning.quran.collections);
  const setNote = useLearningStore((state) => state.setNote);
  const toggleBookmark = useLearningStore((state) => state.toggleBookmark);
  const toggleCollectionVerse = useLearningStore((state) => state.toggleCollectionVerse);
  const createCollection = useLearningStore((state) => state.createCollection);
  const [word, setWord] = useState(0);
  const [draft, setDraft] = useState(() => notes[verseKey] ?? "");
  const [saved, setSaved] = useState<string | null>(null);
  const [name, setName] = useState("");
  const noteKey = noteKeyOf(verseKey, word);
  const existing = notes[noteKey];

  function choose(next: number) {
    setWord(next);
    setDraft(notes[noteKeyOf(verseKey, next)] ?? "");
    setSaved(null);
  }

  async function save(text: string) {
    await setNote(noteKey, text);
    setDraft(text.trim() ? text : "");
    setSaved(text.trim() ? "Note enregistrée." : "Note supprimée.");
  }

  const action = "btn-3d inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-3 text-sm font-semibold";
  const check = "flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border border-line px-3 text-sm";
  return (
    <section aria-label={`Notes et collections, verset ${verse}`} className="glass mt-3 rounded-2xl p-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-serif font-bold">Ma note</h3>
        <button type="button" onClick={onClose} className="min-h-10 px-2 text-sm font-semibold text-muted">Fermer</button>
      </div>
      <label className="mt-2 block text-xs font-semibold text-muted" htmlFor={`note-target-${verseKey}`}>Porte sur</label>
      <select id={`note-target-${verseKey}`} value={word} onChange={(event) => choose(Number(event.target.value))} className="mt-1 min-h-11 w-full rounded-xl border border-line bg-paper px-3 text-sm">
        <option value={0}>Le verset entier</option>
        {words.map((text, index) => <option key={index} value={index + 1}>{`Mot ${index + 1} : ${text}`}</option>)}
      </select>
      <textarea value={draft} onChange={(event) => { setDraft(event.target.value); setSaved(null); }} maxLength={2000} rows={3} aria-label={word === 0 ? `Note sur le verset ${verse}` : `Note sur le mot ${word}`} placeholder="Ce que vous voulez retenir : sens, contexte, question…" className="mt-2 w-full rounded-xl border border-line bg-paper p-3 text-sm leading-6 outline-none focus:border-mastery" />
      <div className="mt-2 flex flex-wrap gap-2">
        <button type="button" disabled={!draft.trim() || draft.trim() === existing} onClick={() => void save(draft)} className={`${action} btn-primary disabled:opacity-50`}>Enregistrer la note</button>
        {existing && <button type="button" onClick={() => void save("")} className="inline-flex min-h-11 items-center gap-2 px-2 text-sm font-semibold text-muted"><Trash2 size={15} aria-hidden />Supprimer la note</button>}
      </div>
      <p aria-live="polite" className="mt-1 min-h-5 text-xs text-muted">{saved}</p>

      <fieldset className="mt-3 border-t border-line pt-3">
        <legend className="font-serif font-bold">Enregistrer dans…</legend>
        <div className="mt-2 grid gap-2">
          <label className={check}><input type="checkbox" checked={bookmarks.includes(verseKey)} onChange={() => void toggleBookmark(verseKey)} className="size-5 accent-[var(--mastery)]" />Favoris</label>
          {collections.map((collection) => (
            <label key={collection.id} className={check}><input type="checkbox" checked={collection.verses.includes(verseKey)} onChange={() => void toggleCollectionVerse(collection.id, verseKey)} className="size-5 accent-[var(--mastery)]" />{collection.name}</label>
          ))}
        </div>
        <form className="mt-2 flex gap-2" onSubmit={(event) => { event.preventDefault(); void createCollection(name, verseKey).then((id) => { if (id) setName(""); }); }}>
          <input value={name} onChange={(event) => setName(event.target.value)} maxLength={60} aria-label="Nom de la nouvelle collection" placeholder="Nouvelle collection" className="min-h-11 min-w-0 flex-1 rounded-xl border border-line bg-paper px-3 text-sm outline-none focus:border-mastery" />
          <button type="submit" disabled={!name.trim()} className={`${action} btn-soft disabled:opacity-50`}><FolderPlus size={16} aria-hidden />Créer</button>
        </form>
      </fieldset>
    </section>
  );
}
