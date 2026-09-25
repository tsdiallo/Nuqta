import { describe, expect, it, vi } from "vitest";
import { Reciter, type AudioLike, type RecitationState } from "./reciter";

function fakeAudio() {
  const audio = { src: "", playbackRate: 1, onended: null, onerror: null, play: vi.fn(() => Promise.resolve()), pause: vi.fn() } as unknown as AudioLike & { play: ReturnType<typeof vi.fn>; pause: ReturnType<typeof vi.fn> };
  return audio;
}

function setup() {
  const audios: ReturnType<typeof fakeAudio>[] = [];
  const states: RecitationState[] = [];
  const reciter = new Reciter(1, 7, (state) => states.push(state), () => { const audio = fakeAudio(); audios.push(audio); return audio; });
  const onVerse = vi.fn();
  reciter.configure({ repeat: false, speed: 1, onVerse });
  const [verseAudio, wordAudio] = audios;
  const end = () => (verseAudio.onended as () => void)();
  return { reciter, verseAudio, wordAudio, states, onVerse, end, last: () => states.at(-1) };
}

describe("Reciter", () => {
  it("reads on verse after verse and stops after the last one", () => {
    const { reciter, verseAudio, onVerse, end, last } = setup();
    reciter.playVerse(6);
    expect(verseAudio.src).toBe("https://everyayah.com/data/Alafasy_128kbps/001006.mp3");
    end();
    expect(verseAudio.src).toContain("001007.mp3");
    expect(onVerse).toHaveBeenLastCalledWith(7);
    end();
    expect(last()).toMatchObject({ verse: 7, playing: false });
  });

  it("plays a single verse only when asked, or repeats it", () => {
    const { reciter, verseAudio, end, last } = setup();
    reciter.playVerse(2, false);
    end();
    expect(last()).toMatchObject({ verse: 2, playing: false });
    reciter.configure({ repeat: true, speed: 0.75, onVerse: () => {} });
    reciter.playVerse(2);
    end();
    expect(verseAudio.src).toContain("001002.mp3");
    expect(verseAudio.playbackRate).toBe(0.75);
    expect(last()?.playing).toBe(true);
  });

  it("pauses the verse to say one word, then reports it done", () => {
    const { reciter, verseAudio, wordAudio, last } = setup();
    reciter.playVerse(1);
    reciter.playWord(1, 3);
    expect(verseAudio.pause).toHaveBeenCalled();
    expect(wordAudio.src).toBe("https://audio.qurancdn.com/wbw/001_001_003.mp3");
    expect(last()).toMatchObject({ word: { verse: 1, word: 3 }, playing: false });
    (wordAudio.onended as () => void)();
    expect(last()?.word).toBeNull();
  });

  it("explains a network failure", () => {
    const { reciter, verseAudio, last } = setup();
    reciter.playVerse(1);
    (verseAudio.onerror as () => void)();
    expect(last()).toMatchObject({ playing: false, error: expect.stringContaining("connexion") });
  });
});
