import { verseAudioUrl, wordAudioUrl } from "./data";
import { verseAfter, type Speed } from "./recitation";

export type RecitationState = {
  verse: number | null;
  word: { verse: number; word: number } | null;
  playing: boolean;
  error: string | null;
};

export type AudioLike = Pick<HTMLAudioElement, "play" | "pause" | "src" | "playbackRate" | "onended" | "onerror">;

export const IDLE: RecitationState = { verse: null, word: null, playing: false, error: null };

// Plays a surah verse by verse (Alafasy) and single words (word by word). One element for the
// verses and one for words, so a word pauses the verse and the learner resumes it with play.
export class Reciter {
  private state: RecitationState = IDLE;
  private readonly verseAudio: AudioLike;
  private readonly wordAudio: AudioLike;
  private mode = { repeat: false, continuous: true, speed: 1 as Speed };
  private onVerse: (verse: number) => void = () => {};

  constructor(private readonly surah: number, private readonly verseCount: number, private readonly onChange: (state: RecitationState) => void, createAudio: () => AudioLike = () => new Audio()) {
    this.verseAudio = createAudio();
    this.wordAudio = createAudio();
    this.verseAudio.onended = () => {
      const current = this.state.verse;
      const next = current === null ? null : verseAfter(current, this.verseCount, this.mode);
      if (next === null) this.update({ playing: false });
      else this.playVerse(next, this.mode.continuous);
    };
    this.verseAudio.onerror = () => this.update({ playing: false, error: "Récitation indisponible : vérifiez votre connexion." });
    this.wordAudio.onended = () => this.update({ word: null });
    this.wordAudio.onerror = () => this.update({ word: null, error: "Audio du mot indisponible : vérifiez votre connexion." });
  }

  configure(options: { repeat: boolean; speed: Speed; onVerse(verse: number): void }) {
    this.mode = { ...this.mode, repeat: options.repeat, speed: options.speed };
    this.onVerse = options.onVerse;
    this.verseAudio.playbackRate = options.speed;
    this.wordAudio.playbackRate = options.speed;
  }

  playVerse(verse: number, continuous = true) {
    this.wordAudio.pause();
    this.mode.continuous = continuous;
    this.verseAudio.src = verseAudioUrl(this.surah, verse);
    this.verseAudio.playbackRate = this.mode.speed;
    this.update({ verse, word: null, playing: true, error: null });
    this.onVerse(verse);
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

  dispose() {
    this.verseAudio.pause();
    this.wordAudio.pause();
  }

  private update(patch: Partial<RecitationState>) {
    this.state = { ...this.state, ...patch };
    this.onChange(this.state);
  }
}
