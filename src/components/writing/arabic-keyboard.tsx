"use client";

import { Delete, Space } from "lucide-react";
import { KEYBOARD_ROWS } from "@/features/writing/keyboard-layout";

const KEY = "grid h-11 min-w-0 flex-1 place-items-center rounded-lg bg-surface font-arabic text-xl text-ink shadow-[0_2px_0_var(--line)] active:translate-y-px active:shadow-none";

// Keys never take the focus, so the text field keeps its caret while typing.
export function ArabicKeyboard({ onKey, onBackspace }: { onKey(char: string): void; onBackspace(): void }) {
  return (
    <div role="group" aria-label="Clavier arabe" dir="rtl" className="mt-4 select-none rounded-2xl bg-line/40 p-1.5">
      {KEYBOARD_ROWS.map((row, index) => (
        <div key={index} className="mt-1.5 flex gap-1 first:mt-0">
          {row.map((key) => (
            <button key={key.char} type="button" data-char={key.char} aria-label={key.name} onMouseDown={(event) => event.preventDefault()} onClick={() => onKey(key.char)} className={KEY}>
              <span lang="ar" aria-hidden={key.name ? true : undefined}>{key.label}</span>
            </button>
          ))}
        </div>
      ))}
      <div className="mt-1.5 flex gap-1">
        <button type="button" aria-label="Espace" onMouseDown={(event) => event.preventDefault()} onClick={() => onKey(" ")} className={`${KEY} flex-[4]`}><Space size={20} aria-hidden /></button>
        <button type="button" aria-label="Effacer" onMouseDown={(event) => event.preventDefault()} onClick={onBackspace} className={`${KEY} flex-[1.5]`}><Delete size={20} aria-hidden /></button>
      </div>
    </div>
  );
}
