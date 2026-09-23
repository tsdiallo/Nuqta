import { del, get, set } from "idb-keyval";
import { z } from "zod";
import { emptyLearningState } from "@/features/progress/model";
import { createMemoryState } from "./memory-repository";
import type { LearningStateV1, LoadedLearningState, StorageMode } from "./types";

const STORAGE_KEY = "nuqta:learning-state:v1";

export type KeyValueDriver = {
  get(key: string): Promise<unknown>;
  set(key: string, value: unknown): Promise<void>;
  del(key: string): Promise<void>;
};

export type LearningRepository = {
  load(): Promise<LoadedLearningState>;
  save(state: LearningStateV1): Promise<StorageMode>;
  export(): Promise<string>;
  reset(): Promise<void>;
};

const browserDriver: KeyValueDriver = { get, set, del };

const lessonProgressSchema = z.record(z.string(), z.object({ completed: z.boolean(), score: z.number().min(0).max(1), attempts: z.number().int().nonnegative() }));
const levelTestsSchema = z.record(z.string(), z.object({ bestScore: z.number().min(0).max(1), passed: z.boolean() }));
const srsCardSchema = z.object({ id: z.string(), contentId: z.string(), contentType: z.enum(["letter", "exercise"]), front: z.string(), back: z.string(), due: z.string(), stability: z.number(), difficulty: z.number(), elapsedDays: z.number(), scheduledDays: z.number(), learningSteps: z.number(), reps: z.number(), lapses: z.number(), state: z.number(), lastReview: z.string().optional() });

function migrateLearningState(value: unknown): LearningStateV1 | null {
  if (typeof value !== "object" || value === null || !("version" in value) || value.version !== 1) return null;
  const candidate = value as Record<string, unknown>;
  const fallback = emptyLearningState();
  const parsed = z.object({
    version: z.literal(1),
    startedAt: z.string().default(fallback.startedAt),
    lessonProgress: lessonProgressSchema.default({}),
    levelTests: levelTestsSchema.default({}),
    mastery: z.record(z.string(), z.number().min(0).max(1)).default({}),
    srsCards: z.record(z.string(), srsCardSchema).default({}),
    preferences: z.object({ weeklyGoal: z.number().int().positive().default(3), motion: z.enum(["system", "reduced"]).default("system") }).default(fallback.preferences),
  }).safeParse(candidate);
  return parsed.success ? parsed.data : null;
}

export function createLearningRepository(driver: KeyValueDriver = browserDriver): LearningRepository {
  const empty = emptyLearningState();
  const memory = createMemoryState(empty);
  let mode: StorageMode = "persistent";

  async function fallBack(): Promise<LoadedLearningState> {
    mode = "temporary";
    return { state: memory.load(), mode };
  }

  return {
    async load() {
      if (mode === "temporary") return { state: memory.load(), mode };
      try {
        const stored = await driver.get(STORAGE_KEY);
        const state = migrateLearningState(stored) ?? empty;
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
      const loaded = await this.load();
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
}
