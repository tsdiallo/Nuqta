"use client";

import { useEffect, useRef, useState } from "react";
import { normalizeFirstName } from "@/features/profile/first-name";

export function NameEditor({ firstName, onSave }: { firstName: string | null; onSave(firstName: string | null): Promise<void> | void }) {
  const [value, setValue] = useState(firstName ?? "");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const dirty = useRef(false);
  useEffect(() => { if (!dirty.current) setValue(firstName ?? ""); }, [firstName]);
  return (
    <section className="mt-6 rounded-2xl border border-line bg-surface p-5">
      <h2 className="font-serif text-xl font-bold">Votre prénom</h2>
      <p className="mt-1 text-sm leading-6 text-muted">Utilisé uniquement pour personnaliser votre accueil sur cet appareil.</p>
      <form className="mt-4" onSubmit={async (event) => {
        event.preventDefault();
        const normalized = normalizeFirstName(value);
        setSaving(true);
        setSaved(false);
        try {
          await onSave(normalized);
          dirty.current = false;
          setValue(normalized ?? "");
          setSaved(true);
        } finally {
          setSaving(false);
        }
      }}>
        <label htmlFor="profile-first-name" className="text-sm font-semibold">Votre prénom</label>
        <input id="profile-first-name" autoComplete="given-name" maxLength={80} value={value} onChange={(event) => { dirty.current = true; setValue(event.target.value); }} className="mt-2 min-h-12 w-full rounded-xl border border-line bg-paper px-4 text-base" />
        <button type="submit" disabled={saving} className="mt-3 min-h-12 w-full rounded-xl bg-primary font-semibold text-on-primary disabled:opacity-50">Enregistrer</button>
        {saved && <p role="status" className="mt-3 text-sm font-semibold text-mastery">Prénom mis à jour</p>}
      </form>
    </section>
  );
}
