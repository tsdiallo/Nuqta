"use client";

import { useEffect, useState } from "react";
import { IDLE, Reciter, type RecitationState } from "@/features/quran/reciter";
import type { RepeatCount, Speed } from "@/features/quran/recitation";
import type { ReciterId } from "@/features/quran/data";
import type { EchoPause } from "@/features/quran/reciter";

export function useRecitation({ surah, verseCount, speed, repeat, onVerse, onRecited, label, reciter: reciterId, echo }: { surah: number; verseCount: number; speed: Speed; repeat: RepeatCount; onVerse(verse: number): void; onRecited?(verse: number): void; label?: string; reciter?: ReciterId; echo?: { enabled: boolean; pause: EchoPause } }) {
  const [state, setState] = useState<RecitationState>(IDLE);
  const [reciter] = useState(() => new Reciter(surah, verseCount, setState));
  const echoEnabled = echo?.enabled ?? false;
  const echoPause = echo?.pause ?? "auto";
  useEffect(() => { reciter.configure({ repeat, speed, onVerse, onRecited, label, reciter: reciterId, echo: { enabled: echoEnabled, pause: echoPause } }); }, [reciter, repeat, speed, onVerse, onRecited, label, reciterId, echoEnabled, echoPause]);
  useEffect(() => () => reciter.dispose(), [reciter]);
  return { state, reciter };
}
