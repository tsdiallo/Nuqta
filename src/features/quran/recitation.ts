export type RecitationMode = { repeat: boolean; continuous: boolean };

// What plays after a verse ends: the same verse when repeating, the next one when reading
// continuously, otherwise nothing.
export function verseAfter(current: number, verseCount: number, mode: RecitationMode): number | null {
  if (mode.repeat) return current;
  if (mode.continuous && current < verseCount) return current + 1;
  return null;
}

export const SPEEDS = [0.75, 1, 1.25] as const;
export type Speed = (typeof SPEEDS)[number];

export function nextSpeed(speed: Speed): Speed {
  return SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length];
}
