export type ReviewRating = "again" | "hard" | "good" | "easy";

export type SrsCard = {
  id: string;
  contentId: string;
  contentType: "letter" | "exercise" | "verse";
  front: string;
  back: string;
  due: string;
  stability: number;
  difficulty: number;
  elapsedDays: number;
  scheduledDays: number;
  learningSteps: number;
  reps: number;
  lapses: number;
  state: number;
  lastReview?: string;
};
