import type { LearningStage } from "@/features/session/types";

export const stageLabels: Record<LearningStage, string> = {
  discover: "Découvrir",
  listen: "Écouter",
  trace: "Tracer",
  recognize: "Reconnaître",
  form: "Choisir la forme",
  read: "Lire",
  challenge: "Défi final",
};

export function SessionHeader({ stage, position, total, combo, xp }: { stage: LearningStage; position: number; total: number; combo: number; xp: number }) {
  const percent = total ? Math.round((position / total) * 100) : 0;
  return (
    <header className="mb-6">
      <div className="flex items-center justify-between gap-3 text-xs font-bold uppercase tracking-[0.08em] text-muted">
        <span>Étape {position} sur {total}</span>
        <span className="flex gap-3"><span>Série {combo}</span><span>{xp} XP</span></span>
      </div>
      <div role="progressbar" aria-label="Progression de la session" aria-valuemin={0} aria-valuemax={total} aria-valuenow={position} className="mt-3 h-2 overflow-hidden rounded-full bg-line">
        <div className="h-full rounded-full bg-mastery transition-[width]" style={{ width: `${percent}%` }} />
      </div>
      <h2 className="mt-5 font-serif text-3xl font-bold">{stageLabels[stage]}</h2>
    </header>
  );
}
