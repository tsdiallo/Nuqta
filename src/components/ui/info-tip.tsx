"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { CircleHelp, X } from "lucide-react";
import { clsx } from "clsx";

// A small « ? » that explains something in place; it closes on Escape or a touch elsewhere.
export function InfoTip({ label, children, className }: { label: string; children: ReactNode; className?: string; align?: "start" | "end" }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const root = useRef<HTMLSpanElement>(null);
  const panel = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (event: Event) => { if (!root.current?.contains(event.target as Node) && !panel.current?.contains(event.target as Node)) setOpen(false); };
    const escape = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", escape);
    return () => { document.removeEventListener("pointerdown", close); document.removeEventListener("keydown", escape); };
  }, [open]);
  return (
    <span ref={root} className={clsx("inline-flex align-middle", className)}>
      <button type="button" aria-label={`Aide : ${label}`} aria-expanded={open} aria-controls={id} onClick={() => setOpen((value) => !value)} className="grid size-8 place-items-center rounded-full text-muted transition hover:bg-line/50 hover:text-ink">
        <CircleHelp size={17} aria-hidden />
      </button>
      {/* In <body>: a frosted ancestor (backdrop-filter) would otherwise hold the fixed panel. */}
      {open && createPortal(
        <span ref={panel} id={id} role="note" className="animate-pop fixed inset-x-4 bottom-28 border border-line bg-surface z-[60] mx-auto block max-w-sm rounded-2xl p-4 text-left text-[0.86rem] font-normal normal-case leading-5 tracking-normal text-ink shadow-2xl">
          <span className="mb-1 flex items-start gap-2"><strong className="flex-1 text-sm">{label}</strong><button type="button" aria-label="Fermer l’aide" onClick={() => setOpen(false)} className="-mr-1 -mt-1 grid size-7 shrink-0 place-items-center rounded-full text-muted hover:bg-line/50"><X size={15} aria-hidden /></button></span>
          {children}
        </span>,
        document.body,
      )}
    </span>
  );
}

// A visible label for icon-only buttons, shown on hover and keyboard focus.
export function HoverTip({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <span className={clsx("group relative inline-flex", className)}>
      {children}
      <span role="presentation" className="pointer-events-none absolute bottom-full left-1/2 z-50 mb-2 -translate-x-1/2 whitespace-nowrap rounded-lg bg-primary px-2 py-1 text-xs font-semibold text-on-primary opacity-0 shadow-lg transition group-hover:opacity-100 group-focus-within:opacity-100">{label}</span>
    </span>
  );
}
