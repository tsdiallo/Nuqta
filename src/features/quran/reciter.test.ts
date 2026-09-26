import { describe, expect, it, vi } from "vitest";
import { Reciter, type AudioLike, type RecitationState } from "./reciter";

function fakeAudio() {
  const audio = { src: "", playbackRate: 1, onended: null, onerror: null, play: vi.fn(() => Promise.resolve()), pause: vi.fn() } as unknown as AudioLike & { play: ReturnType<typeof vi.fn>; pause: ReturnType<typeof vi.fn> };
  return audio;
}

function setup() {
  const audios: ReturnType<typeof fakeAudio>[] = [];
  const states: RecitationState[] = [];
  const reciter = new Reciter(1, 7, (state) => states.push(state), () => { const audio = fakeAudio(); audios.push(audio); return audio; }, undefined);
  const onVerse = vi.fn();
  reciter.configure({ repeat: 1, speed: 1, onVerse });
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
    reciter.configure({ repeat: 3, speed: 0.5, onVerse: () => {}, reciter: "husary" });
    reciter.playVerse(2);
    expect(verseAudio.src).toBe("https://everyayah.com/data/Husary_128kbps/001002.mp3");
    end();
    end();
    expect(verseAudio.src).toContain("001002.mp3");
    expect(verseAudio.playbackRate).toBe(0.5);
    end();
    expect(verseAudio.src).toContain("001003.mp3");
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

describe("Reciter and the Media Session", () => {
  function sessionSetup() {
    const handlers = new Map<string, (() => void) | null>();
    const session = { metadata: null as unknown, playbackState: "none" as MediaSessionPlaybackState, setActionHandler: (action: string, handler: (() => void) | null) => void handlers.set(action, handler) };
    const audios: ReturnType<typeof fakeAudio>[] = [];
    const reciter = new Reciter(114, 6, () => {}, () => { const audio = fakeAudio(); audios.push(audio); return audio; }, session as never);
    reciter.configure({ repeat: 1, speed: 1, onVerse: () => {}, label: "An-Nas" });
    return { reciter, session, handlers, verseAudio: audios[0] };
  }

  it("names the verse for the lock screen and follows play and pause", () => {
    const { reciter, session } = sessionSetup();
    reciter.playVerse(2);
    expect(session.metadata).toMatchObject({ title: "An-Nas 114:2", artist: "Mishary Rashid Alafasy" });
    expect(session.playbackState).toBe("playing");
    reciter.pause();
    expect(session.playbackState).toBe("paused");
  });

  it("answers the lock screen and headphone buttons, then releases them", () => {
    const { reciter, session, handlers, verseAudio } = sessionSetup();
    reciter.playVerse(3);
    handlers.get("nexttrack")?.();
    expect(verseAudio.src).toContain("114004.mp3");
    handlers.get("previoustrack")?.();
    handlers.get("previoustrack")?.();
    expect(verseAudio.src).toContain("114002.mp3");
    handlers.get("pause")?.();
    expect(session.playbackState).toBe("paused");
    handlers.get("play")?.();
    expect(session.playbackState).toBe("playing");
    reciter.dispose();
    expect(handlers.get("play")).toBeNull();
    expect(session.metadata).toBeNull();
  });
});
