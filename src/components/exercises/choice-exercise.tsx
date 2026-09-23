import { Volume2 } from "lucide-react";
import type { Exercise } from "@/features/curriculum/schema";
import { ArabicText } from "@/components/arabic/arabic-text";

export function ChoiceExercise({ exercise, onAnswer, disabled }: { exercise: Exercise; onAnswer(answer: string): void; disabled: boolean }) {
  const choices = exercise.propositions ?? [];
  return (
    <div>
      <p className="text-sm leading-6 text-muted">{exercise.consigne}</p>
      {exercise.audio && <button type="button" aria-label="Écouter" className="mx-auto mt-7 grid size-16 place-items-center rounded-full bg-surface text-ink shadow-sm"><Volume2 size={29} /></button>}
      {exercise.arabe && <ArabicText as="div" className="my-6 text-center text-6xl text-ink">{exercise.arabe}</ArabicText>}
      <h2 className="mt-5 font-serif text-2xl font-bold leading-tight">{exercise.question}</h2>
      {choices.length ? (
        <div className="mt-7 grid gap-3">
          {choices.map((choice) => <button key={choice} type="button" disabled={disabled} onClick={() => onAnswer(choice)} className="min-h-14 rounded-2xl border border-line bg-surface px-4 text-left font-semibold text-ink shadow-sm transition active:scale-[0.99] disabled:opacity-60"><ArabicText as="span" className="text-xl">{choice}</ArabicText></button>)}
        </div>
      ) : <UnavailableExercise onSkip={() => onAnswer(undefined as never)} />}
    </div>
  );
}

function UnavailableExercise({ onSkip }: { onSkip(): void }) {
  return <div className="mt-7 rounded-2xl border border-line bg-surface p-5"><p className="text-sm text-muted">Cet exercice ne contient pas encore de choix exploitables.</p><button type="button" onClick={onSkip} className="mt-4 min-h-12 font-semibold text-ink underline">Passer cet exercice</button></div>;
}
