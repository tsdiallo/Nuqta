# Complete Letter Learning Session Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give every Arabic letter an explicit discover/listen/trace/recognize/form/read learning path, randomized challenge questions, and a motivating result screen.

**Architecture:** Derive a validated pool of typed `LearningStep` objects from the immutable curriculum, then assemble a constrained randomized session using an injected random source. Replace the two-state lesson client with a focused session state machine that reuses the existing audio, choice, and canvas primitives, records mistakes in SRS, and persists XP/skill summaries only at completion.

**Tech Stack:** Next.js 16 App Router, React 19, TypeScript, Zustand, Zod curriculum parsing, existing audio/canvas components, Vitest/Testing Library, Playwright.

**Spec:** `docs/superpowers/specs/2026-09-23-letter-learning-loop-design.md`

## Global Constraints

- Never change the 28 validated letters, their four forms, vocalized names, protected grammar, or hamza/`ayn transliteration distinction.
- Every lesson containing letters exposes tracing before it can be completed; all 28 unique letters receive trace coverage.
- Arabic remains `lang="ar"`, `dir="rtl"`, Noto Naskh, and at least 20 px.
- Randomization may change ordering only; it must not remove the correct answer, duplicate choices, or create two visually identical correct choices.
- Wrong answers return later in the same session, never immediately, with answer choices reshuffled.
- XP and combo do not affect existing mastery scores or unlock thresholds.
- Existing conceptual lessons without `lesson.lettres` retain their current course-plus-exercise flow.
- No new runtime dependency is required.

## Review Focus

- Non-attachable letters can have visually equal isolated/initial and medial/final forms; generated form questions must collapse equal glyphs and remain unambiguous. Task 2 pins this.
- A lesson with 10 letters must include all 10 traces without producing an unbounded 60-question session. Task 3 pins the session-size and interleaving contract.
- Two answer choices that differ only by whitespace or Unicode normalization must not both appear. Tasks 1 and 2 pin this.
- Repeated failure must not grow the queue forever or award full XP repeatedly. Tasks 3 and 4 pin retry caps and reduced retry XP.
- Reloading or leaving before the result screen must not mark a lesson complete or persist partial XP. Task 5 pins this.

---

## File structure

- `src/features/session/types.ts`: shared typed step, skill, answer, and result contracts.
- `src/features/session/random.ts`: injected RNG, shuffle, sample, and normalized uniqueness helpers.
- `src/features/session/letter-step-pool.ts`: pure derivation of validated candidate steps from a lesson.
- `src/features/session/build-session.ts`: bounded, interleaved session assembly.
- `src/features/session/progress.ts`: pure combo, XP, retry, and summary transitions.
- `src/components/learning/learning-session.tsx`: orchestrates the staged experience.
- `src/components/learning/session-header.tsx`: stage/progress/combo/XP chrome.
- `src/components/learning/letter-discovery.tsx`: reuses the validated letter presentation.
- `src/components/learning/session-result.tsx`: explicit completion and actions.
- Existing exercise components remain focused renderers and receive shuffled choices from the session.

### Task 1: Session domain and safe randomization

**Files:**
- Create: `src/features/session/types.ts`
- Create: `src/features/session/random.ts`
- Create: `src/features/session/random.test.ts`

**Interfaces:**
- Produces: `LearningStage`, `LearningStep`, `SessionAnswer`, `SessionItemResult`, `RandomSource`.
- Produces: `shuffle<T>(items: readonly T[], random: RandomSource): T[]` and `uniqueNormalized(values: readonly string[]): string[]`.

- [ ] **Step 1: Write failing randomization tests**

Pin immutability, deterministic injected sequences, uniqueness, and Unicode normalization:

```ts
const source = [0.8, 0.1, 0.6, 0.2];
let index = 0;
const shuffled = shuffle(["ا", "ب", "ت", "ث"], () => source[index++ % source.length]);
expect(shuffled).toEqual(["ت", "ب", "ا", "ث"]);
expect(uniqueNormalized([" ب ", "ب", "ب\u0651", "ب\u0651"])).toEqual(["ب", "بّ"]);
```

Also run 20 seeded shuffles and assert every result contains exactly the original set.

- [ ] **Step 2: Run and observe the missing-module failure**

Run: `npm run test:run -- src/features/session/random.test.ts`

Expected: modules do not exist.

- [ ] **Step 3: Define the session contracts**

Use these public shapes:

```ts
import type { Exercise, Letter } from "@/features/curriculum/schema";
import type { LetterSkill } from "@/features/storage/types";

export type LearningStage = "discover" | LetterSkill | "challenge";
export type RandomSource = () => number;
export type LearningStep = {
  id: string;
  stage: LearningStage;
  skill?: LetterSkill;
  letter?: Letter;
  exercise?: Exercise;
  choices?: string[];
  answer?: unknown;
  challenge: boolean;
};
export type SessionItemResult = {
  stepId: string;
  skill?: LetterSkill;
  correct: boolean;
  retry: boolean;
  xp: number;
};
```

- [ ] **Step 4: Implement Fisher-Yates and normalized uniqueness**

`shuffle` copies the input before Fisher-Yates. `uniqueNormalized` trims values, normalizes them with `NFC`, removes empty values, and retains the first display spelling for each normalized key.

- [ ] **Step 5: Run tests and commit**

Run: `npm run test:run -- src/features/session/random.test.ts`

Expected: pass.

```bash
git add src/features/session/types.ts src/features/session/random.ts src/features/session/random.test.ts
git commit -m "feat: define randomized learning sessions"
```

### Task 2: Validated step-pool generation

**Files:**
- Create: `src/features/session/letter-step-pool.ts`
- Create: `src/features/session/letter-step-pool.test.ts`
- Modify: `src/features/curriculum/content-audit.test.ts`

**Interfaces:**
- Consumes: `Lesson`, `LearningStep`, `RandomSource`, `shuffle`, and `uniqueNormalized`.
- Produces: `buildLetterStepPool(lesson: Lesson, random: RandomSource): LearningStep[]`.

- [ ] **Step 1: Write coverage and invariant tests over the real curriculum**

Iterate every unique curriculum letter and assert its combined generated steps contain `discover`, `listen`, `trace`, `recognize`, `form`, and `read`. For every generated Arabic `answer` or `choice`, assert it belongs to the same letter's validated `lettre`, `formes`, or `exemples[].ar`, or is a validated distractor letter/form from the same lesson.

Add a non-attachable fixture where `isolee === initiale` and `mediane === finale`; require the form step to use unique glyph choices and ask a valid semantic label without two identical visible buttons.

- [ ] **Step 2: Run tests and verify failure**

Run: `npm run test:run -- src/features/session/letter-step-pool.test.ts src/features/curriculum/content-audit.test.ts`

Expected: builder is missing.

- [ ] **Step 3: Generate the six letter competencies**

For each `letter`, create stable IDs `${lesson.id}:${letter.id}:<stage>`:

- `discover`: carries the letter only and is unscored;
- `listen`: uses `letter.audio`, answer `letter.lettre`, and 3 unique letter distractors;
- `trace`: creates a `tracage` exercise using `letter.lettre` and the existing canvas scorer;
- `recognize`: displays the first validated example and asks which target letter it contains;
- `form`: chooses one contextual form entry whose glyph can be distinguished inside that letter's unique form set;
- `read`: displays the first validated vocalized example and asks for the known French/transliteration value from that same example.

When a specific example is absent, omit only the unsupported recognize/read candidate and let the coverage audit fail against real curriculum data; do not invent content.

- [ ] **Step 4: Preserve curated exercises as challenge candidates**

Map existing scored curriculum exercises to `challenge: true`, retain their `explication`, and shuffle only their choices. Do not duplicate a generated stable ID or mutate the parsed lesson.

- [ ] **Step 5: Run coverage tests and inspect any real data gaps**

Run: `npm run test:run -- src/features/session/letter-step-pool.test.ts src/features/curriculum/content-audit.test.ts`

Expected: all 28 unique letters pass; if a real example field is missing, stop and report the exact letter instead of adding unverified Arabic.

- [ ] **Step 6: Commit the generator**

```bash
git add src/features/session/letter-step-pool.ts src/features/session/letter-step-pool.test.ts src/features/curriculum/content-audit.test.ts
git commit -m "feat: generate validated letter practice"
```

### Task 3: Bounded interleaved session assembly

**Files:**
- Create: `src/features/session/build-session.ts`
- Create: `src/features/session/build-session.test.ts`

**Interfaces:**
- Consumes: `buildLetterStepPool`, `LearningStep`, and `RandomSource`.
- Produces: `buildLessonSession(lesson: Lesson, random?: RandomSource): LearningStep[]`.

- [ ] **Step 1: Write failing assembly tests**

For the real 10-letter lesson `n0u2l1`, require:

```ts
expect(session.filter((step) => step.stage === "trace")).toHaveLength(10);
expect(session.length).toBeLessThanOrEqual(24);
expect(session.at(-1)?.stage).toBe("challenge");
expect(new Set(session.map((step) => step.id)).size).toBe(session.length);
```

Require every selected scored step to follow that letter's `discover` step, no more than two trace steps consecutively, at least one selected item from each supported skill, and two different seeded random sources to produce different optional-item ordering with the same mandatory discover/trace set.

- [ ] **Step 2: Verify red tests**

Run: `npm run test:run -- src/features/session/build-session.test.ts`

Expected: builder missing.

- [ ] **Step 3: Implement constrained selection**

For each letter lesson:

1. include one `discover` and one `trace` per letter;
2. compute `capacity = Math.max(0, 24 - mandatory.length)`;
3. fill that capacity from listen/recognize/form/read in skill round-robin order, rotating the target letter with the injected random source so repeated sessions train different letter/skill pairs;
4. reserve the final optional slot for a shuffled curated/generated candidate and mark it `stage: "challenge"` while preserving its real `skill` for scoring;
5. interleave so each letter's discovery precedes its trace and traces are separated where possible;
6. never drop mandatory discover/trace steps; the three real letter-group lessons have 8–10 letters and therefore remain at or below 24 total steps.

For lessons with no letters, return an empty session so `LessonClient` can preserve the legacy runner.

- [ ] **Step 4: Run tests and commit**

Run: `npm run test:run -- src/features/session/build-session.test.ts`

Expected: pass for 1-, 2-, 3-, 8-, and 10-letter fixtures.

```bash
git add src/features/session/build-session.ts src/features/session/build-session.test.ts
git commit -m "feat: assemble bounded letter sessions"
```

### Task 4: Combo, XP, retry, and result model

**Files:**
- Create: `src/features/session/progress.ts`
- Create: `src/features/session/progress.test.ts`
- Modify: `src/stores/use-learning-store.ts`
- Test: `src/stores/use-learning-store.test.ts`

**Interfaces:**
- Produces: `SessionProgress`, `createSessionProgress(total)`, `recordSessionAnswer(progress, result)`, and `buildSessionSummary(progress)`.
- Produces store action: `completeLearningSession(input: { lessonId: string; score: number; contentIds: string[]; xp: number; bestCombo: number; skills: Partial<Record<LetterSkill, SkillSummary>> }): Promise<void>`.

- [ ] **Step 1: Write failing transition tests**

Pin this scoring contract:

- first-attempt correct: 10 XP;
- retry correct: 4 XP;
- incorrect: 0 XP and combo resets to 0;
- discover/unscored: 0 XP;
- maximum two retries per step;
- best combo never decreases;
- skill totals count scored attempts and skill correct counts only correct attempts.

Add a store test proving `completeLearningSession` atomically updates the lesson, cumulative XP, maximum combo, and merged skill totals after hydration.

- [ ] **Step 2: Run focused tests and verify failure**

Run: `npm run test:run -- src/features/session/progress.test.ts src/stores/use-learning-store.test.ts`

Expected: transition module/action missing.

- [ ] **Step 3: Implement pure progress transitions**

Keep the state serializable:

```ts
export type SessionProgress = {
  total: number;
  answered: number;
  correct: number;
  combo: number;
  bestCombo: number;
  xp: number;
  retryCounts: Record<string, number>;
  skills: Partial<Record<LetterSkill, SkillSummary>>;
};
```

Return new objects from every transition. Provide `canRetry(stepId, progress)` and reject a third queue append.

- [ ] **Step 4: Persist completion atomically**

Implement `completeLearningSession` as one hydrate/read/merge/save/set operation. Reuse the existing mastery and lesson-progress calculations rather than calling `completeLesson` and then saving gamification separately.

- [ ] **Step 5: Run tests and commit**

Run: `npm run test:run -- src/features/session/progress.test.ts src/stores/use-learning-store.test.ts`

Expected: pass.

```bash
git add src/features/session/progress.ts src/features/session/progress.test.ts src/stores/use-learning-store.ts src/stores/use-learning-store.test.ts
git commit -m "feat: score learning sessions with xp"
```

### Task 5: Staged learning-session UI and visible tracing

**Files:**
- Create: `src/components/learning/session-header.tsx`
- Create: `src/components/learning/letter-discovery.tsx`
- Create: `src/components/learning/learning-session.tsx`
- Create: `src/components/learning/learning-session.test.tsx`
- Modify: `src/components/exercises/lesson-client.tsx`
- Modify: `src/components/exercises/trace-exercise.tsx`
- Modify: `src/components/exercises/choice-exercise.tsx`
- Modify: `src/app/lecon/[lessonId]/page.tsx`

**Interfaces:**
- Consumes: `buildLessonSession`, session progress transitions, existing exercise renderers, and `completeLearningSession`.
- Produces: `LearningSession({ lesson, onComplete, onReviewCourse })`.

- [ ] **Step 1: Write a failing representative component flow**

Build a two-letter fixture. Assert the UI shows `Découvrir`, then `Écouter`, then an explicit `Tracer` stage containing `<canvas>`, then recognition/form/read/challenge stages according to the built queue. Submit a wrong answer, assert it reappears only after another item and its option order changes. Assert a third failure is not appended.

Also assert the header exposes accessible text such as `Étape 3 sur 10`, `Série 2`, and `20 XP`, and no partial call to `onComplete` occurs before the final result action.

- [ ] **Step 2: Run tests and verify failure**

Run: `npm run test:run -- src/components/learning/learning-session.test.tsx`

Expected: components missing.

- [ ] **Step 3: Implement the header and discovery card**

`SessionHeader` renders a semantic progress bar with `aria-valuenow`, current stage label from this French map, combo, and XP:

```ts
const stageLabels = {
  discover: "Découvrir",
  listen: "Écouter",
  trace: "Tracer",
  recognize: "Reconnaître",
  form: "Choisir la forme",
  read: "Lire",
  challenge: "Défi final",
} satisfies Record<LearningStage, string>;
```

`LetterDiscovery` reuses the validated content anatomy from `LessonCourse`: Arabic glyph, vocalized name, pronunciation, attachment statement, four forms, first example, and audio.

- [ ] **Step 4: Implement the session state machine**

Initialize the randomized queue once with a lazy `useState`. Maintain `position`, `results`, `feedback`, and pure `SessionProgress`. On incorrect scored answers, append a reshuffled clone after at least one pending item when `canRetry` is true. Discover advances through `J’ai compris` without scoring.

Render trace steps through the existing dynamically loaded `TraceExercise`; render other generated questions through `ChoiceExercise`. Continue to use the existing bottom feedback sheet, but include `+10 XP`, current combo, and the skill-specific explanation.

- [ ] **Step 5: Route letter and conceptual lessons correctly**

In `LessonClient`, use `LearningSession` when `lesson.lettres.length > 0`. Keep the current `LessonCourse` plus `ExerciseRunner` path unchanged for conceptual lessons. Do not persist lesson completion until the new session result screen calls its completion callback.

- [ ] **Step 6: Run component tests, existing exercise tests, and lint**

Run: `npm run test:run -- src/components/learning/learning-session.test.tsx src/components/exercises/exercise-runner.test.tsx src/components/trace/trace-canvas.test.tsx src/components/exercises/lesson-client.test.tsx`

Run: `npm run lint`

Expected: pass.

- [ ] **Step 7: Commit the staged UI**

```bash
git add src/components/learning src/components/exercises/lesson-client.tsx src/components/exercises/trace-exercise.tsx src/components/exercises/choice-exercise.tsx src/app/lecon/[lessonId]/page.tsx
git commit -m "feat: guide learners through every letter skill"
```

### Task 6: Dedicated completion result

**Files:**
- Create: `src/components/learning/session-result.tsx`
- Create: `src/components/learning/session-result.test.tsx`
- Modify: `src/components/learning/learning-session.tsx`
- Modify: `src/components/exercises/lesson-client.tsx`

**Interfaces:**
- Consumes: `buildSessionSummary`, lesson identity, and callbacks `onContinue`/`onRetry`.
- Produces: `SessionResult({ summary, onContinue, onRetry })`.

- [ ] **Step 1: Write failing result tests**

Require visible score percentage, `XP gagnés`, `Meilleure série`, five practiced skill rows, and `À revoir` count. Require buttons `Continuer le parcours` and `Refaire le défi`. Verify retry creates a new challenge order, resets in-session combo/XP, and does not duplicate the already persisted completion.

- [ ] **Step 2: Run and verify failure**

Run: `npm run test:run -- src/components/learning/session-result.test.tsx src/components/learning/learning-session.test.tsx`

Expected: result component missing.

- [ ] **Step 3: Implement result semantics and actions**

The final scored answer switches to a result phase. Persist once when entering that phase, guarded by a ref/state flag. `Continuer le parcours` navigates to `/parcours`. `Refaire le défi` rebuilds only the final challenge candidates with a new random source and returns to the session without immediately persisting again.

- [ ] **Step 4: Run tests and commit**

Run: `npm run test:run -- src/components/learning/session-result.test.tsx src/components/learning/learning-session.test.tsx src/components/exercises/lesson-client.test.tsx`

Expected: pass.

```bash
git add src/components/learning/session-result.tsx src/components/learning/session-result.test.tsx src/components/learning/learning-session.tsx src/components/exercises/lesson-client.tsx
git commit -m "feat: celebrate completed learning sessions"
```

### Task 7: Mobile browser acceptance and release gates

**Files:**
- Modify: `tests/e2e/learning-flow.spec.ts`
- Modify: `tests/e2e/visual.spec.ts`
- Modify: `tests/e2e/accessibility.spec.ts`

**Interfaces:**
- Consumes: completed Plan 1 and Tasks 1–6.
- Produces: full cross-feature browser acceptance.

- [ ] **Step 1: Rewrite the representative letter flow**

Use `n0u2l1`, advance from `Découvrir` to `Tracer`, draw with pointer events, and assert the trace is scoreable. Continue through a wrong choice, assert it returns later with a different DOM option order, finish the session, and assert the dedicated result screen shows score, XP, and next actions.

- [ ] **Step 2: Add all-letter trace reachability coverage**

At the session-builder level, coverage already checks all letters. In Playwright, use one editorial-guide letter and one glyph-mask letter to assert both paths render a canvas, accept pointer input, and never show an ungraded placeholder.

- [ ] **Step 3: Add responsive and accessibility coverage**

Capture discovery, trace, challenge, and result at 360×800, 390×844, and 430×932. Assert `scrollWidth <= innerWidth`, Arabic computed font size is at least 20 px, stage progress is named, and axe reports no serious violations.

- [ ] **Step 4: Run the full automated gates**

Run: `npm run test:run`

Run: `npm run lint`

Run: `npm run build`

Run: `npx playwright test --project=chromium`

Expected: every command passes; production build retains the lazy trace chunk.

- [ ] **Step 5: Inspect mobile browser rendering**

Start the production server, open the representative flow in the in-app browser at 390×844, and visually inspect: stage hierarchy, Arabic glyph clarity, canvas guide visibility, touch target size, feedback sheet fit, result-screen balance, and no clipping. Record any mismatch and fix it before proceeding.

- [ ] **Step 6: Commit acceptance coverage**

```bash
git add tests/e2e/learning-flow.spec.ts tests/e2e/visual.spec.ts tests/e2e/accessibility.spec.ts
git commit -m "test: verify complete mobile letter learning"
```

- [ ] **Step 7: Prepare release evidence without deploying**

Record the clean commit SHA, test counts, build result, representative screenshots, and changed-file summary. Do not push or deploy until the user explicitly authorizes the release after reviewing the verified result.
