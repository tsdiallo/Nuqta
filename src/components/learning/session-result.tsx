import type { buildSessionSummary } from "@/features/session/progress";
import type { LetterSkill } from "@/features/storage/types";
import { Confetti } from "@/components/ui/confetti";

type Summary = ReturnType<typeof buildSessionSummary>;

const SKILLS: { id: LetterSkill; label: string }[] = [
  { id: "listen", label: "Écouter" },
  { id: "trace", label: "Tracer" },
  { id: "recognize", label: "Reconnaître" },
  { id: "form", label: "Choisir la forme" },
  { id: "read", label: "Lire" },
];

export function SessionResult({ summary, onContinue, onRetry, continueLabel = "Continuer le parcours" }: { summary: Summary; onContinue(): void; onRetry(): void; continueLabel?: string }) {
  return (
    <section className="space-y-6 pb-8 text-center">
      <div className="animate-pop relative overflow-hidden rounded-[2rem] bg-primary px-6 py-8 text-on-primary shadow-card">
        {summary.score >= 0.8 && <Confetti />}
        <p className="text-sm font-bold uppercase tracking-[0.18em] text-saffron">Bravo</p>
        <h1 className="mt-2 font-display text-3xl font-bold">Leçon terminée !</h1>
        <p className="mt-5 font-display text-6xl font-black text-saffron">{Math.round(summary.score * 100)} %</p>
        <div className="mt-6 grid grid-cols-3 gap-2 text-sm font-bold">
          <div className="rounded-2xl bg-paper/10 px-2 py-3"><span className="block text-lg">{summary.xp} XP</span><span className="text-on-primary/65">gagnés</span></div>
          <div className="rounded-2xl bg-paper/10 px-2 py-3"><span className="block text-lg">Série {summary.bestCombo}</span><span className="text-on-primary/65">record</span></div>
          <div className="rounded-2xl bg-paper/10 px-2 py-3"><span className="block text-lg">{summary.mistakes} à revoir</span><span className="text-on-primary/65">erreurs</span></div>
        </div>
        {summary.fastAnswers > 0 && <p className="mt-4 text-sm font-semibold text-on-primary/80">⚡ {summary.fastAnswers} réponse{summary.fastAnswers > 1 ? "s" : ""} rapide{summary.fastAnswers > 1 ? "s" : ""} · bonus inclus</p>}
      </div>

      <div className="rounded-[2rem] border border-ink/10 bg-white p-5 text-left shadow-card">
        <h2 className="font-display text-xl font-bold text-ink">Tes compétences</h2>
        <ul className="mt-4 space-y-3">
          {SKILLS.map(({ id, label }) => {
            const skill = summary.skills[id] ?? { correct: 0, total: 0 };
            return <li key={id} className="flex items-center justify-between rounded-2xl bg-paper px-4 py-3"><span className="font-semibold">{label}</span><span className="font-bold text-mastery">{skill.correct}/{skill.total}</span></li>;
          })}
        </ul>
      </div>

      <div className="grid gap-3">
        <button type="button" onClick={onContinue} className="btn-3d btn-primary min-h-12 rounded-2xl bg-primary px-5 font-bold text-on-primary">{continueLabel}</button>
        <button type="button" onClick={onRetry} className="min-h-12 rounded-2xl border-2 border-ink bg-transparent px-5 font-bold text-ink">Refaire le défi</button>
      </div>
    </section>
  );
}
