"use client";

import { useState, type ReactNode } from "react";
import { ChevronDown, Sparkles } from "lucide-react";
import { Illustration, type IllustrationName } from "./illustration";

// The header of a main page: what it is for, and a « Comment ça marche ? » the learner can open.
export function PageIntro({ eyebrow, title, description, illustration, steps, children }: { eyebrow: string; title: string; description: ReactNode; illustration: IllustrationName; steps?: { title: string; text: string }[]; children?: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <header className="animate-rise">
      <div className="flex items-center gap-4">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-saffron">{eyebrow}</p>
          <h1 className="mt-1.5 font-serif text-[1.9rem] font-bold leading-tight">{title}</h1>
        </div>
        <Illustration name={illustration} size={104} priority />
      </div>
      <p className="mt-3 text-[0.97rem] leading-6 text-muted">{description}</p>
      {steps && (
        <div className="glass mt-4 rounded-2xl">
          <button type="button" aria-expanded={open} onClick={() => setOpen((value) => !value)} className="flex min-h-12 w-full items-center gap-2 px-4 text-left text-sm font-semibold">
            <Sparkles size={17} className="text-saffron" aria-hidden />
            <span className="flex-1">Comment ça marche ?</span>
            <ChevronDown size={18} aria-hidden className={`transition ${open ? "rotate-180" : ""}`} />
          </button>
          {open && (
            <ol className="grid gap-3 px-4 pb-4">
              {steps.map((step, index) => (
                <li key={step.title} className="animate-rise flex gap-3" style={{ ["--delay" as string]: `${index * 70}ms` }}>
                  <span className="grid size-7 shrink-0 place-items-center rounded-full bg-primary text-xs font-bold text-on-primary">{index + 1}</span>
                  <span className="text-sm leading-5"><strong className="block">{step.title}</strong><span className="text-muted">{step.text}</span></span>
                </li>
              ))}
            </ol>
          )}
        </div>
      )}
      {children}
    </header>
  );
}
