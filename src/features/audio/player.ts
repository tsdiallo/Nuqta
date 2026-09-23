export type AudioResult = { ok: true; source: "file" | "speech" } | { ok: false; reason: "audio-unavailable" | "voice-unavailable" };

export function resolveArabicVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | undefined {
  return voices.find((voice) => voice.lang.toLocaleLowerCase().startsWith("ar"));
}

async function tryAudioFile(slug: string): Promise<boolean> {
  if (!slug || typeof Audio === "undefined") return false;
  return new Promise((resolve) => {
    const audio = new Audio(`/${slug.replace(/^\//, "")}`);
    let settled = false;
    const finish = (available: boolean) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timeout);
      if (!available) audio.pause();
      resolve(available);
    };
    const timeout = window.setTimeout(() => finish(false), 3000);
    audio.addEventListener("canplaythrough", () => finish(true), { once: true });
    audio.addEventListener("playing", () => finish(true), { once: true });
    audio.addEventListener("error", () => finish(false), { once: true });
    void audio.play().catch(() => finish(false));
  });
}

async function waitForVoices(speech: SpeechSynthesis): Promise<SpeechSynthesisVoice[]> {
  const current = speech.getVoices();
  if (current.length) return current;
  return new Promise((resolve) => {
    const timeout = window.setTimeout(() => resolve(speech.getVoices()), 800);
    speech.addEventListener("voiceschanged", () => { window.clearTimeout(timeout); resolve(speech.getVoices()); }, { once: true });
  });
}

export async function speakArabic({ text, slug }: { text: string; slug?: string }): Promise<AudioResult> {
  if (slug && await tryAudioFile(slug)) return { ok: true, source: "file" };
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return { ok: false, reason: "audio-unavailable" };
  const voice = resolveArabicVoice(await waitForVoices(window.speechSynthesis));
  if (!voice) return { ok: false, reason: "voice-unavailable" };
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = voice.lang;
  utterance.voice = voice;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(utterance);
  return { ok: true, source: "speech" };
}
