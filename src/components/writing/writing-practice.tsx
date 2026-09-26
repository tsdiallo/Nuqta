"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Keyboard, RotateCcw } from "lucide-react";
import { useLearningStore } from "@/stores/use-learning-store";
import { ArabicText } from "@/components/arabic/arabic-text";
import { AudioButton } from "@/components/arabic/audio-button";
import { Button } from "@/components/ui/button";
import { diffArabic, isCorrectArabic, type DiffPart } from "@/features/writing/compare";
import { availableWritingItems, type WritingItem } from "@/features/writing/items";
import { buildWritingSession, WRITING_XP, type WritingStep } from "@/features/writing/session";
import type { WritingPreferences } from "@/features/storage/types";
import { ArabicInput } from "./arabic-input";
import { InfoTip } from "@/components/ui/info-tip";

type Result = { correct: boolean; diff: DiffPart[] };

// Rendered behind ProgressGate, so the store is hydrated when the words are chosen.
export function WritingPractice({ items }: { items: WritingItem[] }) {
  const [steps, setSteps] = useState<WritingStep[]>(() => buildWritingSession(availableWritingItems(items, useLearningStore.getState().learning)));
  const [round, setRound] = useState(0);
  return <WritingSession key={round} steps={steps} onRestart={() => { setSteps(buildWritingSession(availableWritingItems(items, useLearningStore.getState().learning))); setRound((value) => value + 1); }} />;
}

function WritingSession({ steps, onRestart }: { steps: WritingStep[]; onRestart(): void }) {
  const preferences = useLearningStore((state) => state.learning.preferences.writing);
  const setPreference = useLearningStore((state) => state.setPreference);
  const completeWriting = useLearningStore((state) => state.completeWriting);
  const [index, setIndex] = useState(0);
  const [typed, setTyped] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const step = steps[index];
  const updatePreferences = (patch: Partial<WritingPreferences>) => void setPreference("writing", { ...preferences, ...patch });

  if (!step) return <Summary correct={correctCount} total={steps.length} onRestart={onRestart} />;

  function check() {
    if (result || !typed.trim()) return;
    const correct = isCorrectArabic(step.item.ar, typed, preferences.harakat);
    setResult({ correct, diff: diffArabic(step.item.ar, typed, preferences.harakat) });
    if (correct) setCorrectCount((value) => value + 1);
  }

  function next() {
    const nextIndex = index + 1;
    if (nextIndex === steps.length) void completeWriting(correctCount * WRITING_XP);
    setIndex(nextIndex);
    setTyped("");
    setResult(null);
    setRevealed(false);
  }

  const dictation = step.mode === "dictation";
  return (
    <div className="pb-56">
      <div role="progressbar" aria-label="Progression de la session" aria-valuemin={0} aria-valuemax={steps.length} aria-valuenow={index} className="h-2 overflow-hidden rounded-full bg-line/70"><div className="h-full rounded-full bg-mastery transition-all" style={{ width: `${(index / steps.length) * 100}%` }} /></div>
      <Settings preferences={preferences} onChange={updatePreferences} />
      <section aria-labelledby="writing-prompt" className="mt-6">
        <h2 id="writing-prompt" className="font-serif text-xl font-bold">{dictation ? "Écrivez ce que vous entendez" : "Recopiez ce mot"}</h2>
        {dictation ? (
          <div className="mt-5">
            <AudioButton key={step.id} text={step.item.ar} onUnavailable={() => setRevealed(true)} />
            {step.item.hint && <p className="mt-3 text-center text-sm text-muted">Indice : {step.item.hint}</p>}
            {revealed && !result && <p className="mt-3 text-center"><span className="text-sm text-muted">Sans le son, recopiez : </span><ArabicText className="text-3xl">{step.item.ar}</ArabicText></p>}
          </div>
        ) : (
          <div className="mt-4 rounded-2xl bg-surface p-4 text-center"><ArabicText as="p" className="text-5xl">{step.item.ar}</ArabicText>{step.item.hint && <p className="mt-2 text-sm text-muted">{step.item.hint}</p>}</div>
        )}
      </section>
      <div className="mt-5"><ArabicInput label="Votre réponse en arabe" value={typed} onChange={setTyped} onSubmit={check} keyboard={preferences.keyboard} disabled={result !== null} /></div>
      {result ? (
        <div aria-live="polite" className={`fixed inset-x-0 bottom-0 z-50 mx-auto max-w-[430px] border-t p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] ${result.correct ? "border-mastery/30 bg-success-soft" : "border-saffron/30 bg-warning-soft"}`}>
          <p className="font-serif text-lg font-bold">{result.correct ? "Bravo !" : "Pas tout à fait"}</p>
          {!result.correct && <Diff parts={result.diff} />}
          <p className="mt-2 text-sm">Réponse : <ArabicText className="text-2xl">{step.item.ar}</ArabicText></p>
          <Button className="mt-3 w-full" onClick={next} autoFocus>Continuer</Button>
        </div>
      ) : (
        <Button className="mt-4 w-full" disabled={!typed.trim()} onClick={check}>Vérifier</Button>
      )}
    </div>
  );
}

function Settings({ preferences, onChange }: { preferences: WritingPreferences; onChange(patch: Partial<WritingPreferences>): void }) {
  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm">
      <div role="radiogroup" aria-label="Clavier" className="flex rounded-xl glass p-1">
        {(["nuqta", "native"] as const).map((keyboard) => (
          <button key={keyboard} type="button" role="radio" aria-checked={preferences.keyboard === keyboard} onClick={() => onChange({ keyboard })} className={`inline-flex min-h-10 items-center gap-1.5 rounded-lg px-3 font-semibold ${preferences.keyboard === keyboard ? "bg-primary text-on-primary" : "text-muted"}`}>
            {keyboard === "nuqta" && <Keyboard size={16} aria-hidden />}{keyboard === "nuqta" ? "Clavier Nuqta" : "Mon clavier"}
          </button>
        ))}
      </div>
      <span className="flex items-center">
      <InfoTip label="Clavier et voyelles" align="start"><span className="block"><strong>Clavier Nuqta</strong> : lettres, hamza et voyelles à l’écran. <strong>Mon clavier</strong> : celui du téléphone, en ajoutant la langue arabe dans ses réglages.</span><span className="mt-1 block"><strong>Voyelles exigées</strong> : les signes (fatha, damma, kasra, soukoun, chadda) comptent dans la correction.</span></InfoTip>
      <label className="flex min-h-10 items-center gap-2">
        <input type="checkbox" role="switch" checked={preferences.harakat === "required"} onChange={(event) => onChange({ harakat: event.target.checked ? "required" : "ignored" })} className="size-5 accent-[var(--mastery)]" />
        Voyelles exigées
      </label>
      </span>
    </div>
  );
}

const PART_STYLE: Record<DiffPart["status"], string> = { ok: "border-line bg-surface", missing: "border-dashed border-[var(--saffron-ink)] bg-saffron/30", extra: "border-danger bg-danger-soft line-through" };
const PART_LABEL: Record<DiffPart["status"], string> = { ok: "juste", missing: "oublié", extra: "en trop" };

// Letters are shown one by one, in their isolated form, so each mistake stays visible.
function Diff({ parts }: { parts: DiffPart[] }) {
  return (
    <div className="mt-2">
      <p className="text-sm">Votre réponse, lettre par lettre :</p>
      <ol dir="rtl" className="mt-2 flex flex-wrap gap-1">
        {parts.map((part, index) => part.text === " "
          ? <li key={index} data-status={part.status} aria-label={`espace ${PART_LABEL[part.status]}`} className={`w-4 rounded-md border ${part.status === "ok" ? "border-transparent" : PART_STYLE[part.status]}`} />
          : <li key={index} data-status={part.status} aria-label={`${part.text} ${PART_LABEL[part.status]}`} className={`grid min-w-10 place-items-center rounded-md border px-1.5 font-arabic text-2xl leading-[1.7] ${PART_STYLE[part.status]}`}><span lang="ar" aria-hidden>{part.text}</span></li>)}
      </ol>
      <p className="mt-2 text-xs text-muted"><span className="rounded border border-dashed border-[var(--saffron-ink)] bg-saffron/30 px-1">pointillé</span> : oublié · <span className="rounded border border-danger bg-danger-soft px-1 line-through">barré</span> : en trop</p>
    </div>
  );
}

function Summary({ correct, total, onRestart }: { correct: number; total: number; onRestart(): void }) {
  return (
    <div className="rounded-[1.5rem] glass p-6 text-center">
      <span className="mx-auto grid size-14 place-items-center rounded-full bg-mastery/15 text-mastery"><Check size={28} aria-hidden /></span>
      <h2 className="mt-4 font-serif text-2xl font-bold">Session terminée</h2>
      <p className="mt-2 text-muted">{correct} / {total} mots bien écrits · +{correct * WRITING_XP} XP</p>
      <Button className="mt-6 inline-flex w-full items-center justify-center gap-2" onClick={onRestart}><RotateCcw size={18} aria-hidden />Nouvelle session</Button>
      <Link href="/" className="mt-3 flex min-h-12 items-center justify-center rounded-2xl border border-line font-semibold">Retour à l’accueil</Link>
    </div>
  );
}
