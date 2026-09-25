"use client";

import { useRef, type KeyboardEvent } from "react";
import type { WritingPreferences } from "@/features/storage/types";
import { ArabicKeyboard } from "./arabic-keyboard";

// With the Nuqta keyboard, `inputMode="none"` keeps the phone's keyboard closed while a
// physical keyboard still works; with the native one, the field behaves like any other.
export function ArabicInput({ value, onChange, onSubmit, keyboard, disabled, label }: { value: string; onChange(value: string): void; onSubmit(): void; keyboard: WritingPreferences["keyboard"]; disabled?: boolean; label: string }) {
  const field = useRef<HTMLTextAreaElement>(null);

  function insert(text: string) {
    const element = field.current;
    const start = element?.selectionStart ?? value.length;
    const end = element?.selectionEnd ?? value.length;
    onChange(value.slice(0, start) + text + value.slice(end));
    requestAnimationFrame(() => element?.setSelectionRange(start + text.length, start + text.length));
  }

  function backspace() {
    const element = field.current;
    const start = element?.selectionStart ?? value.length;
    const end = element?.selectionEnd ?? value.length;
    if (start !== end) { onChange(value.slice(0, start) + value.slice(end)); requestAnimationFrame(() => element?.setSelectionRange(start, start)); return; }
    if (start === 0) return;
    // Removes one code point, so a vowel mark goes before its letter.
    const before = Array.from(value.slice(0, start)).slice(0, -1).join("");
    onChange(before + value.slice(start));
    requestAnimationFrame(() => element?.setSelectionRange(before.length, before.length));
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); onSubmit(); }
  }

  return (
    <div>
      <textarea
        ref={field}
        aria-label={label}
        dir="rtl"
        lang="ar"
        rows={2}
        value={value}
        disabled={disabled}
        inputMode={keyboard === "nuqta" ? "none" : "text"}
        autoCapitalize="off"
        autoCorrect="off"
        autoComplete="off"
        spellCheck={false}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={handleKeyDown}
        className="w-full resize-none rounded-2xl border-2 border-line bg-surface px-4 py-3 font-arabic text-3xl leading-[1.8] outline-none focus:border-ink disabled:opacity-70"
      />
      {keyboard === "nuqta"
        ? !disabled && <ArabicKeyboard onKey={insert} onBackspace={backspace} />
        : <p className="mt-2 text-xs leading-5 text-muted">Ajoutez l’arabe aux claviers de votre téléphone (Réglages › Clavier), puis passez-y avec la touche 🌐.</p>}
    </div>
  );
}
