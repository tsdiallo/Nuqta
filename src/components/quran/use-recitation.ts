"use client";

import { useEffect, useState } from "react";
import { IDLE, Reciter, type RecitationState } from "@/features/quran/reciter";
import type { Speed } from "@/features/quran/recitation";

export function useRecitation({ surah, verseCount, speed, repeat, onVerse }: { surah: number; verseCount: number; speed: Speed; repeat: boolean; onVerse(verse: number): void }) {
  const [state, setState] = useState<RecitationState>(IDLE);
  const [reciter] = useState(() => new Reciter(surah, verseCount, setState));
  useEffect(() => { reciter.configure({ repeat, speed, onVerse }); }, [reciter, repeat, speed, onVerse]);
  useEffect(() => () => reciter.dispose(), [reciter]);
  return { state, reciter };
}
