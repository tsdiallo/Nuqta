"use client";

import { useEffect, useState } from "react";
import { IDLE, Reciter, type RecitationState } from "@/features/quran/reciter";
import type { RepeatCount, Speed } from "@/features/quran/recitation";
import type { ReciterId } from "@/features/quran/data";

export function useRecitation({ surah, verseCount, speed, repeat, onVerse, label, reciter: reciterId }: { surah: number; verseCount: number; speed: Speed; repeat: RepeatCount; onVerse(verse: number): void; label?: string; reciter?: ReciterId }) {
  const [state, setState] = useState<RecitationState>(IDLE);
  const [reciter] = useState(() => new Reciter(surah, verseCount, setState));
  useEffect(() => { reciter.configure({ repeat, speed, onVerse, label, reciter: reciterId }); }, [reciter, repeat, speed, onVerse, label, reciterId]);
  useEffect(() => () => reciter.dispose(), [reciter]);
  return { state, reciter };
}
