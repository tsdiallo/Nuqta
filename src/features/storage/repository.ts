import { del, get, set } from "idb-keyval";
import { z } from "zod";
import { emptyLearningState } from "@/features/progress/model";
import { DAY_KEY_PATTERN, MAX_FREEZES } from "@/features/progress/activity";
import { TRANSLATION_IDS } from "@/features/quran/translations";
import { createMemoryState } from "./memory-repository";
import type { LearningState, LoadedLearningState, StorageMode } from "./types";

const STORAGE_KEY = "nuqta:learning-state:v1";
const BACKUP_KEY = `${STORAGE_KEY}:unreadable-backup`;

export type KeyValueDriver = {
  get(key: string): Promise<unknown>;
  set(key: string, value: unknown): Promise<void>;
  del(key: string): Promise<void>;
};

export type LearningRepository = {
  load(): Promise<LoadedLearningState>;
  save(state: LearningState): Promise<StorageMode>;
  export(): Promise<string>;
  reset(): Promise<void>;
};

const browserDriver: KeyValueDriver = { get, set, del };

const lessonProgressSchema = z.object({ completed: z.boolean(), score: z.number().min(0).max(1), attempts: z.number().int().nonnegative() });
const levelTestsSchema = z.object({ bestScore: z.number().min(0).max(1), passed: z.boolean() });
const VERSE_KEY = /^\d{1,3}:\d{1,3}$/;
const NOTE_KEY = /^\d{1,3}:\d{1,3}(#\d{1,3})?$/;
const collectionSchema = z.object({ id: z.string().min(1), name: z.string().trim().min(1).max(60), verses: z.array(z.string().regex(VERSE_KEY)) });
const surahNumber = z.number().int().min(1).max(114);
const goalSchema = z.union([
  z.object({ id: z.string().min(1), kind: z.literal("daily"), verses: z.number().int().min(1).max(300) }),
  z.object({ id: z.string().min(1), kind: z.literal("span"), first: surahNumber, last: surahNumber, start: z.string().regex(DAY_KEY_PATTERN), end: z.string().regex(DAY_KEY_PATTERN) }).refine((goal) => goal.first <= goal.last && goal.start <= goal.end),
]);
const srsCardSchema = z.object({ id: z.string(), contentId: z.string(), contentType: z.enum(["letter", "exercise", "verse"]), front: z.string(), back: z.string(), due: z.string(), stability: z.number(), difficulty: z.number(), elapsedDays: z.number(), scheduledDays: z.number(), learningSteps: z.number(), reps: z.number(), lapses: z.number(), state: z.number(), lastReview: z.string().optional() });
const skillSummarySchema = z.object({ correct: z.number().int().nonnegative(), total: z.number().int().nonnegative() });
const skillsSchema = z.object({
  listen: skillSummarySchema.optional(),
  trace: skillSummarySchema.optional(),
  recognize: skillSummarySchema.optional(),
  form: skillSummarySchema.optional(),
  read: skillSummarySchema.optional(),
});

function parseOr<T>(schema: z.ZodType<T>, value: unknown, fallback: T): T {
  const parsed = schema.safeParse(value);
  return parsed.success ? parsed.data : fallback;
}

// Keeps every valid item of a list, like parseRecord.
function parseList<T>(schema: z.ZodType<T>, value: unknown): T[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => { const parsed = schema.safeParse(item); return parsed.success ? [parsed.data] : []; });
}

// Keeps every valid entry of a record so one corrupted entry never discards the others.
function parseRecord<T>(schema: z.ZodType<T>, value: unknown): Record<string, T> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return {};
  const result: Record<string, T> = {};
  for (const [key, entry] of Object.entries(value)) {
    const parsed = schema.safeParse(entry);
    if (parsed.success) result[key] = parsed.data;
  }
  return result;
}

function migrateLearningState(value: unknown): LearningState | null {
  if (typeof value !== "object" || value === null || !("version" in value) || ![1, 2, 3].includes(value.version as number)) return null;
  const candidate = value as Record<string, unknown>;
  const fallback = emptyLearningState();
  const preferences = typeof candidate.preferences === "object" && candidate.preferences !== null ? candidate.preferences as Record<string, unknown> : {};
  const gamification = typeof candidate.gamification === "object" && candidate.gamification !== null ? candidate.gamification as Record<string, unknown> : {};
  const quran = typeof candidate.quran === "object" && candidate.quran !== null ? candidate.quran as Record<string, unknown> : {};
  const activity = typeof candidate.activity === "object" && candidate.activity !== null ? candidate.activity as Record<string, unknown> : {};
  const dayKey = z.string().regex(DAY_KEY_PATTERN);
  return {
    version: 3,
    startedAt: parseOr(z.string(), candidate.startedAt, fallback.startedAt),
    lessonProgress: parseRecord(lessonProgressSchema, candidate.lessonProgress),
    levelTests: parseRecord(levelTestsSchema, candidate.levelTests),
    mastery: parseRecord(z.number().min(0).max(1), candidate.mastery),
    srsCards: parseRecord(srsCardSchema, candidate.srsCards),
    preferences: {
      // v1/v2 stored an unused weeklyGoal; it has no daily equivalent, so the default applies.
      dailyGoal: parseOr(z.union([z.literal(10), z.literal(20), z.literal(30)]), preferences.dailyGoal, fallback.preferences.dailyGoal),
      motion: parseOr(z.enum(["system", "reduced"]), preferences.motion, fallback.preferences.motion),
      reminder: parseOr(z.object({ enabled: z.boolean(), time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/) }), preferences.reminder, fallback.preferences.reminder),
      theme: parseOr(z.enum(["system", "light", "dark"]), preferences.theme, fallback.preferences.theme),
      writing: parseOr(z.object({ keyboard: z.enum(["nuqta", "native"]), harakat: z.enum(["required", "ignored"]) }), preferences.writing, fallback.preferences.writing),
    },
    profile: parseOr(z.object({ firstName: z.string().nullable(), onboardingSeen: z.boolean() }), candidate.profile, fallback.profile),
    gamification: {
      xp: parseOr(z.number().nonnegative(), gamification.xp, fallback.gamification.xp),
      bestCombo: parseOr(z.number().int().nonnegative(), gamification.bestCombo, fallback.gamification.bestCombo),
      skills: parseOr(skillsSchema, gamification.skills, fallback.gamification.skills),
    },
    activity: {
      days: Object.fromEntries(Object.entries(parseRecord(z.number().int().nonnegative(), activity.days)).filter(([key]) => DAY_KEY_PATTERN.test(key))),
      frozenDays: parseOr(z.array(dayKey), activity.frozenDays, fallback.activity.frozenDays),
      freezes: parseOr(z.number().int().min(0).max(MAX_FREEZES), activity.freezes, fallback.activity.freezes),
    },
    study: {
      seconds: Object.fromEntries(Object.entries(parseRecord(z.number().nonnegative().max(86_400), (candidate.study as Record<string, unknown> | undefined)?.seconds)).filter(([key]) => DAY_KEY_PATTERN.test(key))),
    },
    quran: {
      lastRead: parseOr(z.object({ surah: z.number().int().min(1).max(114), verse: z.number().int().positive() }).nullable(), quran.lastRead, fallback.quran.lastRead),
      translation: parseOr(z.boolean(), quran.translation, fallback.quran.translation),
      speed: parseOr(z.union([z.literal(0.5), z.literal(0.75), z.literal(1), z.literal(1.25)]), quran.speed, fallback.quran.speed),
      reciter: parseOr(z.enum(["alafasy", "husary", "abdulbasit", "minshawi", "sudais"]), quran.reciter, fallback.quran.reciter),
      repeat: parseOr(z.union([z.literal(1), z.literal(3), z.literal(5), z.literal(10), z.literal(0)]), quran.repeat, fallback.quran.repeat),
      fontSize: parseOr(z.enum(["s", "m", "l", "xl"]), quran.fontSize, fallback.quran.fontSize),
      font: parseOr(z.enum(["naskh", "amiri"]), quran.font, fallback.quran.font),
      follow: parseOr(z.boolean(), quran.follow, fallback.quran.follow),
      echo: parseOr(z.boolean(), quran.echo, fallback.quran.echo),
      echoPause: parseOr(z.union([z.literal("auto"), z.literal(3000), z.literal(5000), z.literal(10000)]), quran.echoPause, fallback.quran.echoPause),
      bookmarks: parseOr(z.array(z.string().regex(VERSE_KEY)), quran.bookmarks, fallback.quran.bookmarks),
      tajweed: parseOr(z.boolean(), quran.tajweed, fallback.quran.tajweed),
      written: parseOr(z.array(z.string().regex(VERSE_KEY)), quran.written, fallback.quran.written),
      translations: parseOr(z.array(z.enum(TRANSLATION_IDS)).min(1).refine((ids) => new Set(ids).size === ids.length), quran.translations, fallback.quran.translations),
      notes: Object.fromEntries(Object.entries(parseRecord(z.string().trim().min(1).max(2000), quran.notes)).filter(([key]) => NOTE_KEY.test(key))),
      collections: parseList(collectionSchema, quran.collections),
      goals: parseList(goalSchema, quran.goals),
      practice: Object.fromEntries(Object.entries(parseRecord(z.object({ best: z.number().min(0).max(1), sessions: z.number().int().positive() }), quran.practice)).filter(([key]) => /^\d{1,3}$/.test(key) && Number(key) >= 1 && Number(key) <= 114)),
      reading: parseOr(z.object({ verses: z.array(z.string().regex(VERSE_KEY)), days: z.record(z.string().regex(DAY_KEY_PATTERN), z.number().int().nonnegative()), today: z.object({ day: z.string(), verses: z.array(z.string().regex(VERSE_KEY)) }) }), quran.reading, fallback.quran.reading),
    },
  };
}

export function createLearningRepository(driver: KeyValueDriver = browserDriver): LearningRepository {
  const empty = emptyLearningState();
  const memory = createMemoryState(empty);
  let mode: StorageMode = "persistent";

  async function fallBack(): Promise<LoadedLearningState> {
    mode = "temporary";
    return { state: memory.load(), mode };
  }

  const repository: LearningRepository = {
    async load() {
      if (mode === "temporary") return { state: memory.load(), mode };
      try {
        const stored = await driver.get(STORAGE_KEY);
        const migrated = migrateLearningState(stored);
        // Unreadable data (e.g. a newer version) is copied aside before the next save overwrites it.
        if (!migrated && stored !== undefined) await driver.set(BACKUP_KEY, stored);
        const state = migrated ?? empty;
        memory.save(state);
        return { state: structuredClone(state), mode };
      } catch {
        return fallBack();
      }
    },
    async save(state) {
      memory.save(state);
      if (mode === "temporary") return mode;
      try {
        await driver.set(STORAGE_KEY, state);
      } catch {
        mode = "temporary";
      }
      return mode;
    },
    async export() {
      const loaded = await repository.load();
      return JSON.stringify(loaded.state, null, 2);
    },
    async reset() {
      const next = emptyLearningState();
      memory.reset(next);
      if (mode === "persistent") {
        try { await driver.del(STORAGE_KEY); } catch { mode = "temporary"; }
      }
    },
  };
  return repository;
}
