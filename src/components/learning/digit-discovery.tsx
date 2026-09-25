import type { Digit } from "@/features/curriculum/schema";
import { ArabicText } from "@/components/arabic/arabic-text";
import { AudioButton } from "@/components/arabic/audio-button";

export function DigitDiscovery({ digit, onContinue }: { digit: Digit; onContinue(): void }) {
  return (
    <div>
      <div className="rounded-[1.5rem] border border-line bg-surface p-5 text-center shadow-[0_8px_30px_rgba(8,46,74,0.06)]">
        <ArabicText as="div" className="text-8xl leading-[1.3]">{digit.chiffre}</ArabicText>
        <p className="mt-2 font-serif text-2xl font-bold">{digit.valeur} · {digit.nom}</p>
        <ArabicText as="p" className="mt-4 text-3xl">{digit.nom_arabe}</ArabicText>
        <p className="mt-1 text-muted">{digit.translitteration}</p>
        <div className="mt-5 flex justify-center"><AudioButton text={digit.nom_arabe} /></div>
        <p className="mt-5 rounded-2xl bg-paper p-3 text-sm leading-6 text-ink/80">Dans un nombre, les chiffres se lisent de gauche à droite, même au milieu d’un texte arabe.</p>
      </div>
      <button type="button" onClick={onContinue} className="mt-5 min-h-14 w-full rounded-2xl bg-saffron font-semibold text-ink">J’ai compris</button>
    </div>
  );
}
