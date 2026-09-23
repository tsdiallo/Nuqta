# Nuqta P1 Platform Remediation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fix the blocking Arabic-font, audio/listening, handwriting, and PWA-icon defects without altering expert-validated Arabic rules.

**Architecture:** Self-host Noto Naskh Arabic through `next/font/local`, serve canonical static audio/icon assets, and retain the current exercise runner contracts. Extend tracing with a font-glyph mask fallback for letters that lack editorial stroke paths, while preserving existing ب/ت/ث trajectories.

**Tech Stack:** Next.js 16 App Router, React 19, TypeScript, Tailwind CSS 4, Vitest/Testing Library, Playwright, Canvas 2D, Web Speech API, static MP3/PNG assets.

**Spec:** `docs/superpowers/specs/2026-09-23-qa-remediation-design.md`

## Global Constraints

- Preserve all expert-validated letter forms, vocalized names, solar/lunar classifications, assimilation rules, orthographic rules, and hamza/`ayn transliteration distinctions.
- Every rendered Arabic run uses `dir="rtl"`, `lang="ar"`, and the dedicated Arabic font.
- Mobile-first behavior must remain correct from 360 px through 430 px.
- Do not Git-push; deployment occurs only after P1, P2, and P3 pass together.
- Commit one subject at a time with its tests.

## Review Focus

- A device with no Arabic speech voice must still play committed MP3 files; a broken MP3 must fall back without blocking the exercise (Task 2 tests both paths).
- A lesson with only one listening exercise must still show the correct answer plus distinct distractors (Task 3 tests a single-exercise lesson).
- Canvas evaluation must tolerate mobile DPR/scaling and reject taps/very short marks (Task 4 tests normalized masks and existing `acceptStroke`).
- A trace exercise for a letter without an editorial reference must render a canvas rather than an ungraded placeholder (Task 4 component/E2E tests ج).
- Installed-app resources must work offline after an upgrade from cache v2 (Task 5 validates manifest URLs and cache shell contents).

---

### Task 1: Load and apply Noto Naskh Arabic

**Files:**
- Create: `src/app/fonts/NotoNaskhArabic-Variable.woff2`
- Create: `src/components/arabic/mixed-text.tsx`
- Create: `src/components/arabic/mixed-text.test.tsx`
- Modify: `src/app/layout.tsx`
- Modify: `src/app/globals.css`
- Modify: `src/components/arabic/arabic-text.tsx`
- Modify: `src/components/arabic/arabic-text.test.tsx`
- Modify: `src/components/exercises/lesson-course.tsx`
- Modify: `tests/e2e/accessibility.spec.ts`

**Interfaces:**
- Produces: `MixedText({ children, className? })` that wraps every Unicode Arabic run in `ArabicText` and leaves French runs in ordinary spans.
- Produces: CSS variable `--font-noto-naskh-arabic` applied by `font-arabic`.

- [ ] **Step 1: Add failing semantic and mixed-script tests**

```tsx
render(<ArabicText>الْعَرَبِيَّةُ</ArabicText>);
expect(screen.getByText("الْعَرَبِيَّةُ")).toHaveAttribute("dir", "rtl");
expect(screen.getByText("الْعَرَبِيَّةُ")).toHaveAttribute("lang", "ar");
expect(screen.getByText("الْعَرَبِيَّةُ")).toHaveClass("font-arabic", "text-[20px]");

render(<MixedText>Exemple : شَمْس · chams</MixedText>);
expect(screen.getByText("شَمْس")).toHaveAttribute("lang", "ar");
expect(screen.getByText("شَمْس")).toHaveAttribute("dir", "rtl");
```

- [ ] **Step 2: Run the focused tests and verify RED**

Run: `npm test -- --run src/components/arabic/arabic-text.test.tsx src/components/arabic/mixed-text.test.tsx`

Expected: failure because `MixedText` does not exist and `ArabicText` lacks the minimum-size class.

- [ ] **Step 3: Add the official local font and minimal components**

Use `next/font/local` in `src/app/layout.tsx`:

```tsx
const notoNaskhArabic = localFont({
  src: "./fonts/NotoNaskhArabic-Variable.woff2",
  variable: "--font-noto-naskh-arabic",
  display: "swap",
  weight: "400 700",
});

<html lang="fr" className={`${notoNaskhArabic.variable} h-full antialiased`}>
```

Point `--font-arabic` to `var(--font-noto-naskh-arabic)` first. Implement `MixedText` with `/([\p{Script=Arabic}\u064B-\u065F\u0670\s]+)/gu`, emitting `ArabicText as="bdi"` for Arabic-containing runs. Change the lesson example line to `<MixedText className="mt-2 text-xl font-semibold">`.

- [ ] **Step 4: Run focused tests and verify GREEN**

Run: `npm test -- --run src/components/arabic/arabic-text.test.tsx src/components/arabic/mixed-text.test.tsx src/features/curriculum/lesson-content.test.ts`

Expected: all selected tests pass.

- [ ] **Step 5: Add a failing browser font assertion**

```ts
await page.goto("/lecon/n0u1l1");
const arabic = page.locator('[lang="ar"]').first();
await expect(arabic).toBeVisible();
expect(await arabic.evaluate((node) => getComputedStyle(node).fontFamily)).toContain("Noto Naskh Arabic");
expect(await page.evaluate(() => [...document.fonts].some((font) => font.family.includes("Noto Naskh")))).toBe(true);
```

- [ ] **Step 6: Run the browser assertion after the implementation**

Run: `npx playwright test tests/e2e/accessibility.spec.ts --project=chromium`

Expected: font assertion passes and existing accessibility checks remain green.

- [ ] **Step 7: Verify and commit the font subject**

Run: `npm test -- --run && npm run lint && git diff --check`

Commit:

```bash
git add src/app/fonts src/app/layout.tsx src/app/globals.css src/components/arabic src/components/exercises/lesson-course.tsx tests/e2e/accessibility.spec.ts
git commit -m "fix: load and apply Arabic font"
```

### Task 2: Provide canonical letter audio assets and resilient playback

**Files:**
- Create: `src/features/audio/catalog.ts`
- Create: `src/features/audio/catalog.test.ts`
- Create: `public/audio/lettres/*.mp3` (28 canonical files)
- Create: `public/audio/voyelles/ba-bou-bi.mp3`
- Modify: `public/data/curriculum_arabe.json`
- Modify: `src/features/audio/player.ts`
- Modify: `src/features/audio/player.test.ts`
- Modify: `src/components/arabic/audio-button.test.tsx`

**Interfaces:**
- Produces: `ARABIC_LETTER_AUDIO: Readonly<Record<string, { name: string; path: string }>>` keyed by the 28 isolated Arabic letters.
- Produces: `letterAudioPath(letter: string): string | undefined`.
- Preserves: `speakArabic({ text, slug }): Promise<AudioResult>`.

- [ ] **Step 1: Add failing catalog and asset-contract tests**

```ts
expect(Object.keys(ARABIC_LETTER_AUDIO)).toHaveLength(28);
for (const entry of Object.values(ARABIC_LETTER_AUDIO)) {
  const bytes = readFileSync(join(process.cwd(), "public", entry.path));
  expect(bytes.length).toBeGreaterThan(1000);
  expect(bytes.subarray(0, 3).toString("ascii")).toBe("ID3");
}
```

Also parse the curriculum, enumerate every `audio` field, and assert `public/<audio>` exists.

- [ ] **Step 2: Run catalog tests and verify RED**

Run: `npm test -- --run src/features/audio/catalog.test.ts src/features/audio/player.test.ts`

Expected: failure because the catalog and files do not exist.

- [ ] **Step 3: Create the canonical catalog and generate assets**

Use safe ASCII names (`alif.mp3`, `ba.mp3`, `ta.mp3`, `tha.mp3`, `jim.mp3`, `ha-emphatic.mp3`, `kha.mp3`, `dal.mp3`, `dhal.mp3`, `ra.mp3`, `zay.mp3`, `sin.mp3`, `shin.mp3`, `sad.mp3`, `dad.mp3`, `tah.mp3`, `zah.mp3`, `ayn.mp3`, `ghayn.mp3`, `fa.mp3`, `qaf.mp3`, `kaf.mp3`, `lam.mp3`, `mim.mp3`, `nun.mp3`, `ha.mp3`, `waw.mp3`, `ya.mp3`). Generate each committed file from its vocalized Arabic letter name with an Arabic TTS voice. Generate `ba-bou-bi.mp3` from `بَ، بُ، بِ`.

Normalize all curriculum audio fields to these canonical paths. Do not alter letter forms, names, or exercise answers.

- [ ] **Step 4: Harden file fallback timing**

Keep `tryAudioFile` first and Web Speech second. Add `canplaythrough` as a successful file signal so cached files resolve before autoplay emits `playing`; retain the 3-second timeout and `audio.pause()` cleanup.

- [ ] **Step 5: Run focused tests and verify GREEN**

Run: `npm test -- --run src/features/audio/catalog.test.ts src/features/audio/player.test.ts src/components/arabic/audio-button.test.tsx`

Expected: 28 catalog entries, all referenced files present, and both file/fallback paths pass.

- [ ] **Step 6: Verify and commit the audio-asset subject**

Run: `git diff --check && npm test -- --run`

Commit:

```bash
git add public/audio public/data/curriculum_arabe.json src/features/audio src/components/arabic/audio-button.test.tsx
git commit -m "fix: provide canonical Arabic letter audio"
```

### Task 3: Make every listening exercise interactive and scored

**Files:**
- Modify: `src/components/exercises/exercise-runner.tsx`
- Modify: `src/components/exercises/exercise-runner.test.tsx`
- Modify: `src/components/exercises/choice-exercise.tsx`
- Modify: `src/components/exercises/lesson-client.tsx`
- Modify: `public/data/curriculum_arabe.json`
- Modify: `tests/e2e/learning-flow.spec.ts`

**Interfaces:**
- Changes: `buildChoiceOptions(exercise, lessonExercises, alphabet = Object.keys(ARABIC_LETTER_AUDIO)): string[] | undefined`.
- Guarantees: a valid `ecoute_audio` exercise with a string response returns 2–4 unique choices containing that response.

- [ ] **Step 1: Add failing single-exercise option tests**

```ts
const exercise = { id: "listen", type: "ecoute_audio", reponse: "ن", audio: "audio/lettres/nun.mp3", consigne: "Écoute", question: "Quelle lettre ?" } satisfies Exercise;
expect(buildChoiceOptions(exercise, [exercise])).toEqual(expect.arrayContaining(["ن"]));
expect(buildChoiceOptions(exercise, [exercise])?.length).toBeGreaterThanOrEqual(2);
```

Render `ExerciseRunner` with that single exercise, click a choice, and assert the normal scored feedback appears without `Continuer sans notation`.

- [ ] **Step 2: Run focused tests and verify RED**

Run: `npm test -- --run src/components/exercises/exercise-runner.test.tsx`

Expected: current builder returns only one choice or the ungraded placeholder.

- [ ] **Step 3: Implement deterministic distractors and repair generic N0 exercises**

Build choices in this order: explicit propositions; correct response; other listening responses in the lesson; canonical alphabet letters. Deduplicate, stop at four, and rotate the alphabet start using a stable exercise-id hash so every question does not show the same distractors.

Update the three generic N0 listening records to concrete `Quelle lettre entends-tu ?` questions with a canonical response, audio path, and four explicit Arabic propositions. Keep the course slide audio for every letter.

- [ ] **Step 4: Run focused tests and verify GREEN**

Run: `npm test -- --run src/components/exercises/exercise-runner.test.tsx src/components/exercises/lesson-client.test.tsx`

Expected: listening questions are interactive and scored.

- [ ] **Step 5: Add and run E2E listening coverage**

Navigate through the course for `n1u1l1`, assert the audio button and at least two choice buttons, choose the correct letter, and assert `Bonne réponse !`.

Run: `npx playwright test tests/e2e/learning-flow.spec.ts --project=chromium`

- [ ] **Step 6: Verify and commit the listening subject**

Run: `npm test -- --run && npm run lint && git diff --check`

Commit:

```bash
git add src/components/exercises public/data/curriculum_arabe.json tests/e2e/learning-flow.spec.ts
git commit -m "fix: make listening exercises scored"
```

### Task 4: Extend handwriting canvas coverage to all trace exercises

**Files:**
- Create: `src/features/trace/glyph-mask.ts`
- Create: `src/features/trace/glyph-mask.test.ts`
- Modify: `src/components/trace/trace-canvas.tsx`
- Modify: `src/components/trace/trace-canvas.test.tsx`
- Modify: `src/components/exercises/trace-exercise.tsx`
- Modify: `src/features/trace/evaluate.ts`
- Modify: `src/features/trace/evaluate.test.ts`
- Modify: `tests/e2e/visual.spec.ts`

**Interfaces:**
- Produces: `evaluateGlyphTrace(strokes: Stroke[], mask: GlyphMask, tolerance = 14): TraceEvaluation`.
- Produces: `GlyphMask = { width: number; height: number; points: Point[] }` from non-transparent glyph pixels.
- Changes: `TraceCanvas` accepts either `reference: Stroke[]` or `targetGlyph: string` and always emits `TraceEvaluation`.

- [ ] **Step 1: Add failing pure glyph-mask scoring tests**

```ts
const mask = { width: 100, height: 100, points: [{ x: 20, y: 50 }, { x: 50, y: 50 }, { x: 80, y: 50 }] };
expect(evaluateGlyphTrace([[{ x: 20, y: 50 }, { x: 80, y: 50 }]], mask).passed).toBe(true);
expect(evaluateGlyphTrace([[{ x: 5, y: 5 }, { x: 5, y: 90 }]], mask).passed).toBe(false);
```

Add a component test for `TraceExercise` with `arabe="ج"` asserting `Zone de tracé` exists and `Tracé guidé en préparation` does not.

- [ ] **Step 2: Run trace tests and verify RED**

Run: `npm test -- --run src/features/trace/glyph-mask.test.ts src/components/trace/trace-canvas.test.tsx`

Expected: missing scorer/API and ج currently returns the placeholder.

- [ ] **Step 3: Implement mask guide and tolerant scoring**

Render the target glyph centered at approximately 72% of canvas height with `font-family: var(--font-noto-naskh-arabic)`. Build the mask from alpha pixels on an offscreen canvas. Score proximity as the fraction of sampled stroke points within tolerance and coverage as occupied mask buckets; require useful path length and both thresholds. Preserve `evaluateTrace` for editorial references and `acceptStroke` for tap rejection.

For all trace exercises without `getEditorialReference`, pass `targetGlyph={exercise.arabe}`. Remove the ungraded placeholder branch.

- [ ] **Step 4: Run focused tests and verify GREEN**

Run: `npm test -- --run src/features/trace src/components/trace src/components/exercises/lesson-client.test.tsx`

Expected: pure scoring, editorial tracing, and glyph fallback pass.

- [ ] **Step 5: Verify a previously unsupported letter at mobile size**

Extend `tests/e2e/visual.spec.ts` to open `n2u1l1`, advance to the ج trace exercise, draw through the canvas with pointer events, and assert `Vérifier mon tracé` becomes enabled.

Run: `npx playwright test tests/e2e/visual.spec.ts --project=chromium`

- [ ] **Step 6: Verify and commit the trace subject**

Run: `npm test -- --run && npm run lint && git diff --check`

Commit:

```bash
git add src/features/trace src/components/trace src/components/exercises/trace-exercise.tsx tests/e2e/visual.spec.ts
git commit -m "fix: support tracing across letter lessons"
```

### Task 5: Add installable PNG PWA icons

**Files:**
- Create: `public/icons/icon-192.png`
- Create: `public/icons/icon-512.png`
- Create: `public/icons/apple-touch-icon.png`
- Create: `src/app/manifest.test.ts`
- Modify: `src/app/manifest.ts`
- Modify: `src/app/layout.tsx`
- Modify: `public/sw-v2.js` (icon shell entries only; cache version changes in P3)
- Modify: `tests/e2e/accessibility.spec.ts`

**Interfaces:**
- Produces public URLs `/icons/icon-192.png`, `/icons/icon-512.png`, and `/icons/apple-touch-icon.png`.

- [ ] **Step 1: Add failing manifest and PNG tests**

Call `manifest()` and assert the 192/512 records. Read each PNG, assert the eight-byte PNG signature, and parse IHDR width/height as 192, 512, and 180 respectively.

- [ ] **Step 2: Run focused tests and verify RED**

Run: `npm test -- --run src/app/manifest.test.ts`

Expected: missing PNG files and manifest records.

- [ ] **Step 3: Rasterize the existing Nuqta mark and update metadata**

Use the existing `public/icons/nuqta.svg` as the sole visual source. Generate square PNGs on the same navy background with the same mark and sufficient safe-area padding. Add manifest records and `metadata.icons.apple = "/icons/apple-touch-icon.png"`. Add all three files to the service-worker shell.

- [ ] **Step 4: Run focused tests and verify GREEN**

Run: `npm test -- --run src/app/manifest.test.ts`

- [ ] **Step 5: Add HTTP 200 browser assertions**

```ts
for (const path of ["/icons/icon-192.png", "/icons/icon-512.png", "/icons/apple-touch-icon.png"]) {
  const response = await page.request.get(path);
  expect(response.status()).toBe(200);
  expect(response.headers()["content-type"]).toBe("image/png");
}
```

Run: `npx playwright test tests/e2e/accessibility.spec.ts --project=chromium`

- [ ] **Step 6: Verify and commit the icon subject**

Run: `npm test -- --run && npm run lint && git diff --check`

Commit:

```bash
git add public/icons src/app/manifest.ts src/app/manifest.test.ts src/app/layout.tsx public/sw-v2.js tests/e2e/accessibility.spec.ts
git commit -m "fix: add installable PWA icons"
```

### Task 6: P1 integration gate

**Files:**
- Modify only if a P1 regression is found; commit the repair with the owning subject.

**Interfaces:**
- Consumes all P1 outputs; produces no new API.

- [ ] **Step 1: Run the complete unit suite**

Run: `npm test -- --run`

Expected: zero failures.

- [ ] **Step 2: Run lint and production build**

Run: `npm run lint && npm run build`

Expected: both exit 0.

- [ ] **Step 3: Run Chromium E2E**

Run: `npx playwright test --project=chromium`

Expected: all tests pass, including font, MP3/PNG HTTP 200, listening scoring, and ج canvas.

- [ ] **Step 4: Confirm repository state**

Run: `git status --short && git log --oneline -6`

Expected: clean working tree and separate font/audio/listening/trace/icon commits.
