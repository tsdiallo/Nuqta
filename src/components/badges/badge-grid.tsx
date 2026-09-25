import type { BadgeStatus } from "@/features/progress/badges";
import { BadgeIcon } from "./badge-icon";

export function BadgeGrid({ badges }: { badges: BadgeStatus[] }) {
  const earned = badges.filter((badge) => badge.earned).length;
  return (
    <section aria-labelledby="badges-title" className="mt-7">
      <div className="flex items-baseline justify-between">
        <h2 id="badges-title" className="font-serif text-xl font-bold">Badges</h2>
        <span className="text-sm font-semibold text-muted">{earned} / {badges.length}</span>
      </div>
      <ul className="mt-4 grid grid-cols-3 gap-3">
        {badges.map((badge) => (
          <li key={badge.id} aria-label={`${badge.title}, ${badge.earned ? "obtenu" : `${badge.current} sur ${badge.target}`} : ${badge.description}`} className={`flex flex-col items-center rounded-2xl border p-3 text-center ${badge.earned ? "border-saffron/50 bg-surface" : "border-line bg-paper"}`}>
            <span className={`grid size-12 place-items-center rounded-full ${badge.earned ? "bg-saffron text-ink" : "bg-[#E4E5E3] text-muted"}`}><BadgeIcon name={badge.icon} /></span>
            <strong className={`mt-2 text-xs leading-4 ${badge.earned ? "text-ink" : "text-muted"}`}>{badge.title}</strong>
            {badge.earned
              ? <span className="mt-1 text-[0.7rem] text-muted">{badge.description}</span>
              : <span aria-hidden className="mt-2 block h-1 w-full overflow-hidden rounded-full bg-line"><span className="block h-full rounded-full bg-mastery" style={{ width: `${(badge.current / badge.target) * 100}%` }} /></span>}
            {!badge.earned && <span aria-hidden className="mt-1 text-[0.7rem] text-muted">{badge.current}/{badge.target}</span>}
          </li>
        ))}
      </ul>
    </section>
  );
}
