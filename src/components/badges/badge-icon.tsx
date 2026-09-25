import { BookOpen, CalendarCheck, Crown, Ear, Flame, Footprints, PenLine, RotateCcw, Sparkles, Star, Target, Trophy, Zap, type LucideIcon } from "lucide-react";
import type { BadgeIcon as BadgeIconName } from "@/features/progress/badges";

const ICONS: Record<BadgeIconName, LucideIcon> = {
  footprints: Footprints, flame: Flame, calendar: CalendarCheck, pen: PenLine, ear: Ear, zap: Zap,
  crown: Crown, trophy: Trophy, target: Target, sparkles: Sparkles, book: BookOpen, rotate: RotateCcw, star: Star,
};

export function BadgeIcon({ name, size = 24 }: { name: BadgeIconName; size?: number }) {
  const Icon = ICONS[name];
  return <Icon size={size} aria-hidden />;
}
