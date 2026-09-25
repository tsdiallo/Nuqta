import type { LearningState } from "@/features/storage/types";
import { getLongestStreak } from "./activity";

export type BadgeIcon = "footprints" | "flame" | "calendar" | "pen" | "ear" | "zap" | "crown" | "trophy" | "target" | "sparkles" | "book" | "rotate" | "star";

export type BadgeDefinition = {
  id: string;
  title: string;
  description: string;
  icon: BadgeIcon;
  target: number;
  measure(state: LearningState): number;
};

export type BadgeStatus = { id: string; title: string; description: string; icon: BadgeIcon; target: number; current: number; earned: boolean };

const completedLessons = (state: LearningState) => Object.values(state.lessonProgress).filter((lesson) => lesson.completed).length;
const crowns = (state: LearningState) => Object.values(state.levelTests).filter((test) => test.passed).length;
const skill = (state: LearningState, name: "trace" | "listen") => state.gamification.skills[name]?.correct ?? 0;
const bestDay = (state: LearningState) => Math.max(0, ...Object.values(state.activity.days));
const reviews = (state: LearningState) => Object.values(state.srsCards).reduce((sum, card) => sum + card.reps, 0);

// Every badge is derived from the saved progress, so nothing new is stored and
// a learner's existing history immediately counts toward them.
export const BADGES: readonly BadgeDefinition[] = [
  { id: "first-lesson", title: "Premiers pas", description: "Terminer une première leçon", icon: "footprints", target: 1, measure: completedLessons },
  { id: "ten-lessons", title: "Sur la bonne voie", description: "Terminer 10 leçons", icon: "book", target: 10, measure: completedLessons },
  { id: "perfect-lesson", title: "Sans faute", description: "Terminer une leçon avec 100 %", icon: "star", target: 1, measure: (state) => Object.values(state.lessonProgress).filter((lesson) => lesson.completed && lesson.score >= 1).length },
  { id: "streak-3", title: "Bonne habitude", description: "Atteindre une série de 3 jours", icon: "flame", target: 3, measure: (state) => getLongestStreak(state.activity) },
  { id: "streak-7", title: "Semaine complète", description: "Atteindre une série de 7 jours", icon: "calendar", target: 7, measure: (state) => getLongestStreak(state.activity) },
  { id: "daily-goal-30", title: "Journée intense", description: "Gagner 30 XP en une journée", icon: "target", target: 30, measure: bestDay },
  { id: "combo-10", title: "Combo parfait", description: "Enchaîner 10 bonnes réponses", icon: "zap", target: 10, measure: (state) => state.gamification.bestCombo },
  { id: "tracer", title: "Calligraphe", description: "Réussir 28 tracés", icon: "pen", target: 28, measure: (state) => skill(state, "trace") },
  { id: "listener", title: "Oreille fine", description: "Reconnaître 28 sons", icon: "ear", target: 28, measure: (state) => skill(state, "listen") },
  { id: "all-letters", title: "Alphabet complet", description: "Pratiquer les 28 lettres", icon: "sparkles", target: 28, measure: (state) => Object.keys(state.mastery).filter((id) => id.startsWith("lettre_")).length },
  { id: "reviewer", title: "Mémoire solide", description: "Faire 20 révisions", icon: "rotate", target: 20, measure: reviews },
  { id: "first-crown", title: "Première couronne", description: "Réussir un test de passage", icon: "crown", target: 1, measure: crowns },
  { id: "five-crowns", title: "Collectionneur", description: "Obtenir 5 couronnes", icon: "trophy", target: 5, measure: crowns },
];

export function computeBadges(state: LearningState): BadgeStatus[] {
  return BADGES.map(({ measure, ...badge }) => {
    const value = measure(state);
    return { ...badge, current: Math.min(value, badge.target), earned: value >= badge.target };
  });
}

export function earnedBadgeIds(state: LearningState): string[] {
  return computeBadges(state).filter((badge) => badge.earned).map((badge) => badge.id);
}
