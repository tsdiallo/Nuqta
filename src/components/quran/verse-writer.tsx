"use client";

import { useState } from "react";
import { useLearningStore } from "@/stores/use-learning-store";
import { Button } from "@/components/ui/button";
import { ArabicInput } from "@/components/writing/arabic-input";
import { diffQuranicWords, type WordPart } from "@/features/writing/compare";
import { WRITING_XP } from "@/features/writing/session";

const PART_STYLE: Record<WordPart["status"], string> = { ok: "bg-mastery/15", missing: "border border-dashed border-[var(--saffron-ink)] bg-saffron/30", extra: "bg-danger-soft line-through" };
const PART_LABEL: Record<WordPart["status"], string> = { ok: "juste", missing: "oublié ou mal écrit", extra: "en trop" };

// Rewrites a verse, from the model or from memory; letters are compared as in the mushaf, without
// its reading marks, and vowels only when the learner asks for them.
export function VerseWriter({ words, fromMemory, onFromMemoryChange, onClose, onCorrect }: { words: string[]; fromMemory: boolean; onFromMemoryChange?(value: boolean): void; onClose?(): void; onCorrect?(): void }) {
  const preferences = useLearningStore((state) => state.learning.preferences.writing);
  const completeWriting = useLearningStore((state) => state.completeWriting);
  const [typed, setTyped] = useState("");
  const [result, setResult] = useState<WordPart[] | null>(null);
  const [rewarded, setRewarded] = useState(false);
  const correct = result !== null && result.every((part) => part.status === "ok");

  function check() {
    if (!typed.trim()) return;
    const parts = diffQuranicWords(words, typed, preferences.harakat);
    setResult(parts);
    if (!parts.every((part) => part.status === "ok")) return;
    if (!rewarded) { setRewarded(true); void completeWriting(WRITING_XP); }
    onCorrect?.();
  }

  return (
    <section aria-label="Écrire ce verset" className="mt-3 rounded-2xl border border-line bg-surface p-4">
      {(onFromMemoryChange || onClose) && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          {onFromMemoryChange && <label className="flex min-h-10 items-center gap-2"><input type="checkbox" role="switch" checked={fromMemory} onChange={(event) => onFromMemoryChange(event.target.checked)} className="size-5 accent-[var(--mastery)]" />De mémoire</label>}
          {onClose && <button type="button" onClick={onClose} className="min-h-10 px-2 font-semibold text-muted">Fermer</button>}
        </div>
      )}
      <p className="mt-1 text-xs leading-5 text-muted">Écrivez comme dans le mushaf. Les signes de lecture (pauses, petites lettres) ne comptent pas{preferences.harakat === "required" ? ", les voyelles oui" : ", ni les voyelles"}.</p>
      <div className="mt-3"><ArabicInput label="Votre verset en arabe" value={typed} onChange={(value) => { setTyped(value); setResult(null); }} onSubmit={check} keyboard={preferences.keyboard} /></div>
      <Button className="mt-3 w-full" disabled={!typed.trim()} onClick={check}>Vérifier</Button>
      {result && (
        <div aria-live="polite" className={`mt-3 rounded-xl p-3 ${correct ? "bg-success-soft" : "bg-warning-soft"}`}>
          <p className="font-serif font-bold">{correct ? `Verset juste !${rewarded ? ` +${WRITING_XP} XP` : ""}` : "Presque : voici la correction mot par mot"}</p>
          {!correct && (
            <ol dir="rtl" className="mt-2 flex flex-wrap gap-1.5">
              {result.map((part, index) => <li key={index} data-status={part.status} aria-label={`${part.text} : ${PART_LABEL[part.status]}`} className={`rounded-md px-1.5 font-arabic text-xl leading-[1.9] ${PART_STYLE[part.status]}`}><span lang="ar" aria-hidden>{part.text}</span></li>)}
            </ol>
          )}
        </div>
      )}
    </section>
  );
}
