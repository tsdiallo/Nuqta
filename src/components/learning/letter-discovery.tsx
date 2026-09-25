import type { Letter } from "@/features/curriculum/schema";
import { ArabicText } from "@/components/arabic/arabic-text";
import { AudioButton } from "@/components/arabic/audio-button";
import { MixedText } from "@/components/arabic/mixed-text";

const formLabels: Record<string, string> = { isolee: "Isolée", initiale: "Initiale", mediane: "Médiane", finale: "Finale" };

export function LetterDiscovery({ letter, onContinue }: { letter: Letter; onContinue(): void }) {
  const example = letter.exemples[0];
  return (
    <div>
      <div className="rounded-[1.5rem] border border-line bg-surface p-5 shadow-[0_8px_30px_rgba(8,46,74,0.06)]">
        <ArabicText as="div" className="text-center text-7xl leading-[1.4]">{letter.lettre}</ArabicText>
        <MixedText as="h3" className="mt-2 text-center font-serif text-2xl font-bold">{letter.nom}</MixedText>
        <p className="mt-4 leading-7 text-muted">Translittération : {letter.translitteration}. Prononciation : {letter.prononciation}. {letter.attachable ? "Cette lettre s’attache aux lettres voisines." : "Cette lettre ne s’attache pas à la lettre suivante."}</p>
        {letter.audio && <div className="mt-5 flex justify-center"><AudioButton text={letter.lettre} slug={letter.audio} /></div>}
        <div className="mt-6 grid grid-cols-2 gap-3">{Object.entries(letter.formes).map(([name, value]) => <div key={name} className="rounded-2xl bg-paper p-3 text-center"><span className="text-xs text-muted">{formLabels[name] ?? name}</span><ArabicText as="div" className="mt-1 text-4xl">{value}</ArabicText></div>)}</div>
        {example && <div className="mt-6 rounded-2xl bg-success-soft p-4"><p className="text-xs font-bold uppercase tracking-[0.08em] text-success-ink">Exemple</p><MixedText as="p" className="mt-2 text-xl font-semibold">{`${example.ar} · ${example.fr}`}</MixedText>{example.sens && <p className="mt-1 text-sm text-ink/75">{example.sens}</p>}</div>}
      </div>
      <button type="button" onClick={onContinue} className="mt-5 min-h-14 w-full rounded-2xl bg-saffron font-semibold text-ink">J’ai compris</button>
    </div>
  );
}
