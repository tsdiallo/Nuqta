import type { SrsCard } from "@/features/srs/model";
import type { TranslationId } from "@/features/quran/translations";

export type LessonProgress = {
  completed: boolean;
  score: number;
  attempts: number;
};

export type LevelTestProgress = {
  bestScore: number;
  passed: boolean;
};

export type LetterSkill = "listen" | "trace" | "recognize" | "form" | "read";

export type SkillSummary = { correct: number; total: number };

export type LearnerProfile = { firstName: string | null; onboardingSeen: boolean };

export type GamificationState = {
  xp: number;
  bestCombo: number;
  skills: Partial<Record<LetterSkill, SkillSummary>>;
};

export type DailyGoal = 10 | 20 | 30;

// Which keyboard types Arabic on the writing page, and whether vowels count in the answer.
export type WritingPreferences = { keyboard: "nuqta" | "native"; harakat: "required" | "ignored" };

// One entry per local calendar day (YYYY-MM-DD) with the XP earned that day.
export type ActivityState = {
  days: Record<string, number>;
  frozenDays: string[];
  freezes: number;
};

// A named list of verse keys, besides the favourites.
export type VerseCollection = { id: string; name: string; verses: string[] };

// « 5 versets par jour », or a stretch of surahs (first..last) to cover between two days.
export type QuranGoal =
  | { id: string; kind: "daily"; verses: number }
  | { id: string; kind: "span"; first: number; last: number; start: string; end: string };

// Verses heard to the end or written from memory: all of them, and how many new ones each day.
export type QuranReading = { verses: string[]; days: Record<string, number>; today: { day: string; verses: string[] } };

// Where the learner stopped in the Quran, and how the reader is set up.
export type QuranState = {
  lastRead: { surah: number; verse: number } | null;
  translation: boolean;
  speed: 0.5 | 0.75 | 1 | 1.25;
  reciter: "alafasy" | "husary" | "abdulbasit" | "minshawi" | "sudais";
  // Times each verse is recited before moving on; 0 repeats it until paused.
  repeat: 1 | 3 | 5 | 10 | 0;
  fontSize: "s" | "m" | "l" | "xl";
  font: "naskh" | "amiri";
  // Highlight the word being recited.
  follow: boolean;
  // « Écouter → répéter »: a pause after each recitation for the learner to repeat.
  echo: boolean;
  echoPause: "auto" | 3000 | 5000 | 10000;
  // Verse keys such as "2:255", in the order they were added.
  bookmarks: string[];
  tajweed: boolean;
  // Verse keys written correctly from memory on the « Apprendre à écrire le Coran » path.
  written: string[];
  // French translations shown under each verse, compared side by side when there are several.
  translations: TranslationId[];
  // Personal notes keyed by verse (« 2:255 ») or word (« 2:255#3 »).
  notes: Record<string, string>;
  collections: VerseCollection[];
  goals: QuranGoal[];
  reading: QuranReading;
  // Exercise sessions per surah (« 112 »): best score (0 to 1) and number of sessions.
  practice: Record<string, { best: number; sessions: number }>;
};

export type LearningStateV3 = {
  version: 3;
  startedAt: string;
  lessonProgress: Record<string, LessonProgress>;
  levelTests: Record<string, LevelTestProgress>;
  mastery: Record<string, number>;
  srsCards: Record<string, SrsCard>;
  preferences: {
    dailyGoal: DailyGoal;
    motion: "system" | "reduced";
    reminder: { enabled: boolean; time: string };
    writing: WritingPreferences;
    theme: "system" | "light" | "dark";
  };
  profile: LearnerProfile;
  gamification: GamificationState;
  activity: ActivityState;
  quran: QuranState;
  // Seconds of active study per local day (YYYY-MM-DD), for « temps d’étude cette semaine ».
  study: { seconds: Record<string, number> };
};

export type LearningState = LearningStateV3;

export type StorageMode = "persistent" | "temporary";

export type LoadedLearningState = {
  state: LearningState;
  mode: StorageMode;
};
