"use client";

import { useEffect, useRef, useState } from "react";
import { normalizeFirstName } from "@/features/profile/first-name";

export function WelcomeNameDialog({ onSave }: { onSave(firstName: string | null): Promise<void> | void }) {
  const [value, setValue] = useState("");
  const [saving, setSaving] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const dialog = dialogRef.current;
    const siblings = dialog ? Array.from(dialog.parentElement?.children ?? []).filter((element) => element !== dialog) as HTMLElement[] : [];
    const previousInert = siblings.map((element) => element.inert);
    siblings.forEach((element) => { element.inert = true; });
    inputRef.current?.focus();
    return () => {
      siblings.forEach((element, index) => { element.inert = previousInert[index]; });
      previousFocus?.focus();
    };
  }, []);

  function containFocus(event: React.KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "Tab") return;
    const controls = Array.from(dialogRef.current?.querySelectorAll<HTMLElement>('input, button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])') ?? []);
    if (!controls.length) return;
    const first = controls[0];
    const last = controls[controls.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  }

  async function save(firstName: string | null) {
    setSaving(true);
    try {
      await onSave(firstName);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div ref={dialogRef} onKeyDown={containFocus} role="dialog" aria-modal="true" aria-labelledby="welcome-name-title" className="fixed inset-0 z-[70] grid place-items-end bg-black/50 p-3 sm:place-items-center">
      <form onSubmit={(event) => { event.preventDefault(); void save(normalizeFirstName(value)); }} className="w-full max-w-[400px] rounded-[1.75rem] bg-surface p-6 shadow-2xl">
        <p className="text-xs font-bold uppercase tracking-[0.12em] text-saffron">Bienvenue sur Nuqta</p>
        <h2 id="welcome-name-title" className="mt-2 font-serif text-2xl font-bold">Comment souhaitez-vous être appelé ?</h2>
        <p className="mt-2 text-sm leading-6 text-muted">Votre prénom reste uniquement sur cet appareil.</p>
        <label htmlFor="welcome-first-name" className="mt-5 block text-sm font-semibold">Prénom</label>
        <input ref={inputRef} id="welcome-first-name" autoComplete="given-name" maxLength={80} value={value} onChange={(event) => setValue(event.target.value)} className="mt-2 min-h-14 w-full rounded-2xl border border-line bg-paper px-4 text-base outline-none focus:border-mastery" />
        <div className="mt-5 grid gap-3">
          <button type="submit" disabled={saving} className="min-h-14 rounded-2xl bg-primary font-semibold text-on-primary disabled:opacity-50">Continuer</button>
          <button type="button" disabled={saving} onClick={() => { void save(null); }} className="min-h-12 rounded-2xl font-semibold text-muted disabled:opacity-50">Plus tard</button>
        </div>
      </form>
    </div>
  );
}
