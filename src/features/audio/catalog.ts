type LetterAudio = { name: string; path: string };

export const ARABIC_LETTER_AUDIO = {
  "ا": { name: "أَلِف", path: "audio/lettres/alif.mp3" },
  "ب": { name: "بَاء", path: "audio/lettres/ba.mp3" },
  "ت": { name: "تَاء", path: "audio/lettres/ta.mp3" },
  "ث": { name: "ثَاء", path: "audio/lettres/tha.mp3" },
  "ج": { name: "جِيم", path: "audio/lettres/jim.mp3" },
  "ح": { name: "حَاء", path: "audio/lettres/ha-emphatic.mp3" },
  "خ": { name: "خَاء", path: "audio/lettres/kha.mp3" },
  "د": { name: "دَال", path: "audio/lettres/dal.mp3" },
  "ذ": { name: "ذَال", path: "audio/lettres/dhal.mp3" },
  "ر": { name: "رَاء", path: "audio/lettres/ra.mp3" },
  "ز": { name: "زَاي", path: "audio/lettres/zay.mp3" },
  "س": { name: "سِين", path: "audio/lettres/sin.mp3" },
  "ش": { name: "شِين", path: "audio/lettres/shin.mp3" },
  "ص": { name: "صَاد", path: "audio/lettres/sad.mp3" },
  "ض": { name: "ضَاد", path: "audio/lettres/dad.mp3" },
  "ط": { name: "طَاء", path: "audio/lettres/tah.mp3" },
  "ظ": { name: "ظَاء", path: "audio/lettres/zah.mp3" },
  "ع": { name: "عَيْن", path: "audio/lettres/ayn.mp3" },
  "غ": { name: "غَيْن", path: "audio/lettres/ghayn.mp3" },
  "ف": { name: "فَاء", path: "audio/lettres/fa.mp3" },
  "ق": { name: "قَاف", path: "audio/lettres/qaf.mp3" },
  "ك": { name: "كَاف", path: "audio/lettres/kaf.mp3" },
  "ل": { name: "لَام", path: "audio/lettres/lam.mp3" },
  "م": { name: "مِيم", path: "audio/lettres/mim.mp3" },
  "ن": { name: "نُون", path: "audio/lettres/nun.mp3" },
  "ه": { name: "هَاء", path: "audio/lettres/ha.mp3" },
  "و": { name: "وَاو", path: "audio/lettres/waw.mp3" },
  "ي": { name: "يَاء", path: "audio/lettres/ya.mp3" },
} as const satisfies Readonly<Record<string, LetterAudio>>;

export function letterAudioPath(letter: string): string | undefined {
  return ARABIC_LETTER_AUDIO[letter as keyof typeof ARABIC_LETTER_AUDIO]?.path;
}
