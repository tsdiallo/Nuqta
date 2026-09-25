import { Monitor, Moon, Sun } from "lucide-react";
import type { ThemePreference } from "@/features/theme/theme";

const OPTIONS: { value: ThemePreference; label: string; icon: typeof Sun }[] = [
  { value: "system", label: "Système", icon: Monitor },
  { value: "light", label: "Clair", icon: Sun },
  { value: "dark", label: "Sombre", icon: Moon },
];

export function ThemePicker({ theme, onChange }: { theme: ThemePreference; onChange(theme: ThemePreference): void }) {
  return (
    <fieldset className="mt-5 rounded-2xl border border-line bg-surface p-4">
      <legend className="px-1 text-sm font-semibold">Apparence</legend>
      <div className="mt-2 grid grid-cols-3 gap-2">
        {OPTIONS.map(({ value, label, icon: Icon }) => (
          <label key={value} className={`flex min-h-16 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border text-center has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ink ${theme === value ? "border-ink bg-paper" : "border-line"}`}>
            <input type="radio" name="theme" value={value} checked={theme === value} onChange={() => onChange(value)} className="sr-only" />
            <Icon size={18} aria-hidden />
            <span className="text-sm font-semibold">{label}</span>
          </label>
        ))}
      </div>
      <p className="mt-2 text-xs leading-5 text-muted">« Système » suit le réglage clair ou sombre de votre appareil.</p>
    </fieldset>
  );
}
