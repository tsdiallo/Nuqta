export type RepeatCount = 1 | 3 | 5 | 10 | 0;
export type RecitationMode = { repeat: RepeatCount; continuous: boolean };

// What plays after a verse ends, given how many times it has been heard: the same verse
// until it has been recited `repeat` times (0: until paused), then the next one when
// reading continuously, otherwise nothing.
export function verseAfter(current: number, verseCount: number, mode: RecitationMode, plays = 1): number | null {
  if (mode.repeat === 0 || plays < mode.repeat) return current;
  if (mode.continuous && current < verseCount) return current + 1;
  return null;
}

export const REPEATS: readonly RepeatCount[] = [1, 3, 5, 10, 0];
export const repeatLabel = (repeat: RepeatCount) => (repeat === 0 ? "∞" : `×${repeat}`);

export function nextRepeat(repeat: RepeatCount): RepeatCount {
  return REPEATS[(REPEATS.indexOf(repeat) + 1) % REPEATS.length];
}

export const SPEEDS = [0.5, 0.75, 1, 1.25] as const;
export type Speed = (typeof SPEEDS)[number];

export function nextSpeed(speed: Speed): Speed {
  return SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length];
}
