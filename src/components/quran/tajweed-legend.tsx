import { TAJWEED_RULES, type TajweedCode } from "@/features/quran/tajweed";

// One entry per color: rules sharing a color are listed together.
const GROUPS: TajweedCode[][] = [["h", "l", "s"], ["n"], ["p"], ["o"], ["m"], ["q"], ["g"], ["f"], ["c"], ["i"], ["a"], ["u"], ["w"], ["d", "b"]];

export function TajweedLegend() {
  return (
    <details className="mt-5 rounded-2xl border border-line bg-surface p-4 text-sm">
      <summary className="cursor-pointer font-semibold">Légende du tajwid</summary>
      <ul className="mt-3 grid gap-1.5">
        {GROUPS.map((group) => (
          <li key={group.join("")} className="flex items-start gap-2">
            <span aria-hidden className={`tj-${group[0]} mt-1 size-3 shrink-0 rounded-full bg-current`} />
            <span>{group.map((code) => TAJWEED_RULES[code]).join(" · ")}</span>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs leading-5 text-muted">Règles de tajwid : alquran.cloud, appliquées au texte Tanzil sans le modifier.</p>
    </details>
  );
}
