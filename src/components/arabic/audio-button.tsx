"use client";

import { useState } from "react";
import { Volume2 } from "lucide-react";
import { speakArabic, type AudioResult } from "@/features/audio/player";

export function AudioButton({ text, slug, speak = speakArabic, onUnavailable }: { text: string; slug?: string; speak?: (input: { text: string; slug?: string }) => Promise<AudioResult>; onUnavailable?: () => void }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  return <div className="text-center"><button type="button" aria-label="Écouter" disabled={busy} onClick={async () => { setBusy(true); setMessage(null); const result = await speak({ text, slug }); setBusy(false); if (!result.ok) { setMessage("Audio indisponible sur cet appareil. Vous pouvez continuer sans le son."); onUnavailable?.(); } }} className="mx-auto grid size-16 place-items-center rounded-full bg-surface text-ink shadow-sm disabled:opacity-50"><Volume2 size={29} /></button>{message && <p role="status" className="mt-3 text-sm text-muted">{message}</p>}</div>;
}
