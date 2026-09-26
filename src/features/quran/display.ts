import type { QuranState } from "@/features/storage/types";

// Size and line height of the verse text: Amiri Quran sets its marks higher, so it needs more room.
const SIZES: Record<QuranState["fontSize"], string> = { s: "text-[1.5rem]", m: "text-[1.85rem]", l: "text-[2.3rem]", xl: "text-[2.8rem]" };

export const FONT_SIZES: { value: QuranState["fontSize"]; label: string }[] = [
  { value: "s", label: "Petit" },
  { value: "m", label: "Moyen" },
  { value: "l", label: "Grand" },
  { value: "xl", label: "Très grand" },
];

export const FONTS: { value: QuranState["font"]; label: string; note: string }[] = [
  { value: "naskh", label: "Naskh", note: "Lisible, pour apprendre" },
  { value: "amiri", label: "Amiri Quran", note: "Calligraphie du mushaf" },
];

export function verseTextClass({ fontSize, font }: Pick<QuranState, "fontSize" | "font">): string {
  return `${SIZES[fontSize]} ${font === "amiri" ? "font-quran leading-[2.6]" : "font-arabic leading-[2.3]"}`;
}
