"use client";

import { useState } from "react";
import { ArrowLeft, ArrowRight, BookOpen } from "lucide-react";
import { ArabicText } from "@/components/arabic/arabic-text";
import { MixedText } from "@/components/arabic/mixed-text";
import { AudioButton } from "@/components/arabic/audio-button";
import type { LessonSlide } from "@/features/curriculum/lesson-content";

const formLabels: Record<string, string> = { isolee: "Isolée", initiale: "Initiale", mediane: "Médiane", finale: "Finale" };

export function LessonCourse({ title, slides, onStart, actionLabel = "Commencer les exercices" }: { title: string; slides: LessonSlide[]; onStart(): void; actionLabel?: string }) {
  const [index, setIndex] = useState(0);
  const slide = slides[index];
  const isLast = index === slides.length - 1;
  if (!slide) return null;

  return (
    <section aria-label={`Cours : ${title}`}>
      <div className="flex items-center gap-3 text-saffron"><BookOpen size={20} aria-hidden /><span className="text-xs font-bold uppercase tracking-[0.12em]">Cours · {index + 1}/{slides.length}</span></div>
      <h2 className="mt-4 font-serif text-3xl font-bold leading-tight">Comprendre avant de pratiquer</h2>
      <div className="mt-6 min-h-[25rem] rounded-[1.5rem] border border-line bg-surface p-5 shadow-[0_8px_30px_rgba(8,46,74,0.06)]">
        {slide.arabic && <ArabicText as="div" className="text-center text-7xl leading-[1.4] text-ink">{slide.arabic}</ArabicText>}
        <MixedText as="h3" className={`${slide.arabic ? "mt-3 text-center" : ""} font-serif text-2xl font-bold`}>{slide.title}</MixedText>
        <MixedText as="p" className="mt-4 leading-7 text-muted">{slide.body}</MixedText>
        {slide.audio && <div className="mt-5 flex justify-center"><AudioButton text={slide.arabic ?? slide.title} slug={slide.audio} /></div>}
        {slide.forms && <div className="mt-6 grid grid-cols-2 gap-3">{Object.entries(slide.forms).map(([name, value]) => <div key={name} className="rounded-2xl bg-paper p-3 text-center"><span className="text-xs text-muted">{formLabels[name] ?? name}</span><ArabicText as="div" className="mt-1 text-4xl">{value}</ArabicText></div>)}</div>}
        {slide.example && <div className="mt-6 rounded-2xl bg-success-soft p-4"><p className="text-xs font-bold uppercase tracking-[0.08em] text-success-ink">Exemple</p><MixedText as="p" className="mt-2 text-xl font-semibold">{slide.example}</MixedText>{slide.exampleMeaning && <MixedText as="p" className="mt-1 text-sm text-muted">{slide.exampleMeaning}</MixedText>}</div>}
      </div>
      <div className="mt-5 grid grid-cols-[auto_1fr] gap-3">
        <button type="button" aria-label="Notion précédente" disabled={index === 0} onClick={() => setIndex((current) => current - 1)} className="grid size-14 place-items-center rounded-2xl border border-line bg-surface disabled:opacity-35"><ArrowLeft aria-hidden /></button>
        {isLast ? <button type="button" onClick={onStart} className="flex min-h-14 items-center justify-center gap-2 rounded-2xl bg-primary px-5 font-semibold text-on-primary">{actionLabel}<ArrowRight size={19} aria-hidden /></button> : <button type="button" onClick={() => setIndex((current) => current + 1)} className="flex min-h-14 items-center justify-center gap-2 rounded-2xl bg-saffron px-5 font-semibold text-ink">Notion suivante<ArrowRight size={19} aria-hidden /></button>}
      </div>
    </section>
  );
}
