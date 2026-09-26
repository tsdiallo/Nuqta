import { reciterById, verseAudioUrl, wordAudioUrl, type ReciterId } from "./data";
import { verseAfter, type RepeatCount, type Speed } from "./recitation";

export type RecitationState = {
  verse: number | null;
  word: { verse: number; word: number } | null;
  playing: boolean;
  error: string | null;
};

export type AudioLike = Pick<HTMLAudioElement, "play" | "pause" | "src" | "playbackRate" | "onended" | "onerror">;
export type MediaSessionLike = Pick<MediaSession, "setActionHandler"> & { metadata: MediaMetadata | null; playbackState: MediaSessionPlaybackState };

const defaultMediaSession = (): MediaSessionLike | undefined => (typeof navigator !== "undefined" && "mediaSession" in navigator ? navigator.mediaSession : undefined);

export const IDLE: RecitationState = { verse: null, word: null, playing: false, error: null };

// Plays a surah verse by verse (Alafasy) and single words (word by word). One element for the
// verses and one for words, so a word pauses the verse and the learner resumes it with play.
// The Media Session shows the verse on the lock screen and in the notification, with play,
// pause, previous and next: the recitation goes on when the learner switches to another app.
export class Reciter {
  private state: RecitationState = IDLE;
  private readonly verseAudio: AudioLike;
  private readonly wordAudio: AudioLike;
  private mode: { repeat: RepeatCount; continuous: boolean; speed: Speed } = { repeat: 1, continuous: true, speed: 1 };
  private reciterId: ReciterId = "alafasy";
  // How many times the current verse has been recited in a row.
  private plays = 0;
  private onVerse: (verse: number) => void = () => {};
  private label = "";

  constructor(private readonly surah: number, private readonly verseCount: number, private readonly onChange: (state: RecitationState) => void, createAudio: () => AudioLike = () => new Audio(), private readonly session: MediaSessionLike | undefined = defaultMediaSession()) {
    this.verseAudio = createAudio();
    this.wordAudio = createAudio();
    this.verseAudio.onended = () => {
      const current = this.state.verse;
      const next = current === null ? null : verseAfter(current, this.verseCount, this.mode, this.plays);
      if (next === null) this.update({ playing: false });
      else if (next === current) this.start(current);
      else this.playVerse(next, this.mode.continuous);
    };
    this.verseAudio.onerror = () => this.update({ playing: false, error: "Récitation indisponible : vérifiez votre connexion." });
    this.wordAudio.onended = () => this.update({ word: null });
    this.wordAudio.onerror = () => this.update({ word: null, error: "Audio du mot indisponible : vérifiez votre connexion." });
    this.session?.setActionHandler("play", () => this.resume());
    this.session?.setActionHandler("pause", () => this.pause());
    this.session?.setActionHandler("stop", () => this.pause());
    this.session?.setActionHandler("previoustrack", () => this.playVerse(Math.max(1, (this.state.verse ?? 1) - 1), this.mode.continuous));
    this.session?.setActionHandler("nexttrack", () => this.playVerse(Math.min(this.verseCount, (this.state.verse ?? 0) + 1), this.mode.continuous));
  }

  configure(options: { repeat: RepeatCount; speed: Speed; onVerse(verse: number): void; label?: string; reciter?: ReciterId }) {
    this.mode = { ...this.mode, repeat: options.repeat, speed: options.speed };
    this.reciterId = options.reciter ?? this.reciterId;
    this.onVerse = options.onVerse;
    this.label = options.label ?? this.label;
    this.verseAudio.playbackRate = options.speed;
    this.wordAudio.playbackRate = options.speed;
  }

  playVerse(verse: number, continuous = true) {
    this.mode.continuous = continuous;
    this.plays = 0;
    this.start(verse);
    this.onVerse(verse);
  }

  // Plays a verse once more, counting it toward its repetitions.
  private start(verse: number) {
    this.wordAudio.pause();
    this.plays += 1;
    this.verseAudio.src = verseAudioUrl(this.surah, verse, this.reciterId);
    this.verseAudio.playbackRate = this.mode.speed;
    this.update({ verse, word: null, playing: true, error: null });
    this.describe(verse);
    this.verseAudio.play().catch(() => this.update({ playing: false }));
  }

  playWord(verse: number, word: number) {
    this.verseAudio.pause();
    this.wordAudio.src = wordAudioUrl(this.surah, verse, word);
    this.wordAudio.playbackRate = this.mode.speed;
    this.update({ word: { verse, word }, playing: false, error: null });
    this.wordAudio.play().catch(() => this.update({ word: null }));
  }

  pause() {
    this.verseAudio.pause();
    this.update({ playing: false });
  }

  // Continues the paused verse where it stopped (lock screen or headphones).
  resume() {
    if (this.state.verse === null) { this.playVerse(1); return; }
    this.update({ playing: true, error: null });
    this.verseAudio.play().catch(() => this.update({ playing: false }));
  }

  dispose() {
    this.verseAudio.pause();
    this.wordAudio.pause();
    for (const action of ["play", "pause", "stop", "previoustrack", "nexttrack"] as const) this.session?.setActionHandler(action, null);
    if (this.session) { this.session.metadata = null; this.session.playbackState = "none"; }
  }

  private describe(verse: number) {
    if (!this.session) return;
    const init = { title: `${this.label ? `${this.label} ` : ""}${this.surah}:${verse}`, artist: reciterById(this.reciterId).name, album: "Le Coran · Nuqta", artwork: [{ src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" }] };
    this.session.metadata = typeof MediaMetadata === "function" ? new MediaMetadata(init) : (init as unknown as MediaMetadata);
  }

  private update(patch: Partial<RecitationState>) {
    this.state = { ...this.state, ...patch };
    if (this.session) this.session.playbackState = this.state.playing ? "playing" : this.state.verse === null ? "none" : "paused";
    this.onChange(this.state);
  }
}
