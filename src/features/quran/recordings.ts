import { createStore, del, get, set, type UseStore } from "idb-keyval";

// The learner's own recitation of a verse, kept on the device only (one per verse).
export type Recording = { key: string; blob: Blob; recordedAt: string; durationMs: number };

let store: UseStore | null = null;
const recordings = () => (store ??= createStore("nuqta-recordings", "recordings"));

export type RecordingStore = { get(key: string): Promise<Recording | undefined>; set(recording: Recording): Promise<void>; delete(key: string): Promise<void> };

export const deviceRecordings: RecordingStore = {
  get: (key) => get<Recording>(key, recordings()),
  set: (recording) => set(recording.key, recording, recordings()),
  delete: (key) => del(key, recordings()),
};

// The best audio format the browser can record: Opus in WebM (Chrome, Firefox) or AAC in MP4 (Safari).
export function recordingMimeType(isSupported: (type: string) => boolean = (type) => typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(type)): string | undefined {
  return ["audio/webm;codecs=opus", "audio/webm", "audio/mp4"].find(isSupported);
}

export function formatDuration(ms: number): string {
  const seconds = Math.round(ms / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

// Plays a recording (a Blob) and frees its object URL; kept outside React components.
export function createBlobPlayer(createAudio: () => HTMLAudioElement = () => new Audio()) {
  let audio: HTMLAudioElement | null = null;
  let url: string | null = null;
  const release = () => { if (url) URL.revokeObjectURL(url); url = null; };
  return {
    play(blob: Blob, onEnd: () => void) {
      audio?.pause();
      release();
      url = URL.createObjectURL(blob);
      audio ??= createAudio();
      audio.src = url;
      audio.onended = onEnd;
      return audio.play();
    },
    pause() { audio?.pause(); },
    dispose() { audio?.pause(); release(); },
  };
}
