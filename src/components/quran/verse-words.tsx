"use client";

import { toArabicDigits, type Verse } from "@/features/quran/data";
import { maskWord, type MaskLevel } from "@/features/quran/memorize";
import { tajweedSegments } from "@/features/quran/tajweed";

// The words of a verse, each one a button that plays it; masked words reveal themselves on touch.
export function VerseWords({ verse, tajweed, level = 0, revealed, activeWord, onWord, textClass = "font-arabic text-[1.85rem] leading-[2.3]" }: { verse: Verse; tajweed: boolean; level?: MaskLevel; revealed?: ReadonlySet<number>; activeWord?: number; onWord(index: number, wasMasked: boolean): void; textClass?: string }) {
  const segments = tajweed ? tajweedSegments(verse) : null;
  return (
    <p dir="rtl" lang="ar" className={`mt-2 ${textClass}`}>
      {verse.words.map((word, index) => {
        const { shown, hidden } = revealed?.has(index) ? { shown: word, hidden: "" } : maskWord(word, index, level);
        const masked = hidden !== "";
        return (
          <span key={index}>
            <button type="button" aria-label={masked ? `Mot ${index + 1} masqué` : undefined} data-masked={masked || undefined} onClick={() => onWord(index, masked)} className={`rounded-lg px-0.5 transition duration-300 ease-out ${revealed?.has(index) ? "ink-in" : ""} ${activeWord === index ? "-translate-y-0.5 bg-saffron/40 shadow-[0_6px_14px_-8px_rgba(217,155,43,0.9)]" : "hover:bg-line/50"}`}>
              {!masked && segments ? segments[index].map((segment, piece) => segment.rule ? <span key={piece} className={`tj-${segment.rule}`}>{segment.text}</span> : segment.text) : shown}
              {masked && <span aria-hidden className="rounded bg-line/80 text-transparent">{hidden}</span>}
            </button>{" "}
          </span>
        );
      })}
      <span aria-label={`fin du verset ${verse.n}`} className="text-[1.4rem] text-mastery">﴿{toArabicDigits(verse.n)}﴾</span>
    </p>
  );
}
