// The standard Arabic (PC) layout, read from right to left, plus a row of hamza seats
// and a row of vowel marks so every vocalized word of the curriculum can be typed.
export type KeyDefinition = { char: string; label: string; name?: string };

const letters = (row: string) => row.split(" ").map((char) => ({ char, label: char }));
const mark = (char: string, name: string) => ({ char, label: `◌${char}`, name });

export const KEYBOARD_ROWS: readonly (readonly KeyDefinition[])[] = [
  letters("ض ص ث ق ف غ ع ه خ ح ج د"),
  letters("ش س ي ب ل ا ت ن م ك ط"),
  letters("ذ ئ ء ؤ ر ى ة و ز ظ"),
  letters("أ إ آ لا"),
  [
    mark("َ", "Fatha"),
    mark("ُ", "Damma"),
    mark("ِ", "Kasra"),
    mark("ْ", "Soukoun"),
    mark("ّ", "Chadda"),
    mark("ً", "Tanwin fatha"),
    mark("ٌ", "Tanwin damma"),
    mark("ٍ", "Tanwin kasra"),
    mark("ٰ", "Alif suscrit"),
  ],
];

export const KEYBOARD_CHARS: ReadonlySet<string> = new Set(KEYBOARD_ROWS.flat().flatMap((key) => Array.from(key.char)));
