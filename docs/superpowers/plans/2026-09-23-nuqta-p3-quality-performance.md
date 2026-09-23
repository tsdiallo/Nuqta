# Nuqta P3 Quality and Performance Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Finish the secondary QA corrections, reduce initial exercise JavaScript, run full mobile/offline validation, and deploy the verified revision to Vercel.

**Architecture:** Reuse the mixed-script primitive from P1 for level titles, make the service worker's navigation fallback explicit and versioned, and isolate tracing behind `next/dynamic` inside the existing client exercise runner. Preserve the already-correct skipped-feedback behavior with regression evidence rather than unnecessary product changes.

**Tech Stack:** Next.js 16, React 19, TypeScript, Service Worker/Cache API, `next/dynamic`, Vitest, Playwright, Vercel CLI.

**Spec:** `docs/superpowers/specs/2026-09-23-qa-remediation-design.md`

## Global Constraints

- Interface remains French; Arabic runs remain `dir="rtl"`, `lang="ar"`, and Noto Naskh Arabic.
- Preserve the accepted Nuqta visual system and all expert-validated Arabic content.
- Validate 360–430 px mobile layouts and a desktop viewport.
- Do not Git-push.
- Deploy only after all unit, lint, build, E2E, asset, and content gates pass.

## Review Focus

- A skipped trace or unavailable exercise must never use the green success icon or `Bonne réponse !` copy (Task 1 pins the complete feedback state).
- A level title with French punctuation around Arabic must preserve visual order and accessible text (Task 1 tests segmented rendering).
- A cached known route must still open offline while an uncached unknown route shows `/offline` content (Task 2 tests both branches against a production server).
- Dynamically loading tracing must not flash the ungraded placeholder or lose answer callbacks (Task 3 tests the loading and loaded paths).
- A service-worker upgrade must delete `nuqta-v2`, activate `nuqta-v3`, and include the new font/audio/icon shell assets needed by installed users (Task 2 inspects cache behavior).

---

### Task 1: Correct mixed-script level titles and protect non-scored feedback

**Files:**
- Modify: `src/features/progress/level-path.tsx`
- Modify: `src/features/progress/level-path.test.tsx`
- Modify: `src/app/(tabs)/parcours/[levelId]/page.tsx`
- Modify: `src/components/exercises/exercise-runner.test.tsx`
- Reuse: `src/components/arabic/mixed-text.tsx`

**Interfaces:**
- Consumes: `MixedText({ children, className? })` from P1.
- Preserves: skipped result copy `Exercice non noté` and hides the explanation for skipped feedback.

- [ ] **Step 1: Add failing mixed-title tests**

Render a level titled `Alphabet — ب ت ث` and assert the Arabic run has `dir="rtl"`, `lang="ar"`, while the containing link's accessible name still includes the complete title. Add a level-detail rendering test or extract a small `LevelTitle` component if necessary to test both overview and detail usage without duplicating segmentation logic.

- [ ] **Step 2: Run level tests and verify RED**

Run: `npm test -- --run src/features/progress/level-path.test.tsx`

Expected: the subtitle/detail title currently renders as an unsplit mixed text node.

- [ ] **Step 3: Apply `MixedText` to every mixed level title**

Use the same visible strings and hierarchy. Do not duplicate the Arabic substring in the main heading. Preserve French punctuation and spacing outside the `<bdi>` run.

- [ ] **Step 4: Add skipped-feedback regression coverage**

Render an exercise path whose answer is `{ skipped: true }`, then assert:

```ts
expect(screen.getByRole("status")).toHaveTextContent("Exercice non noté");
expect(screen.getByRole("status")).not.toHaveTextContent("Bonne réponse !");
expect(screen.getByRole("status")).not.toHaveTextContent(exercise.explication!);
```

This test may pass immediately because the production behavior is already correct; do not alter product code merely to force a RED state.

- [ ] **Step 5: Run focused tests and verify GREEN**

Run: `npm test -- --run src/features/progress/level-path.test.tsx src/components/exercises/exercise-runner.test.tsx`

- [ ] **Step 6: Verify and commit the UI semantics subject**

Run: `npm test -- --run && npm run lint && git diff --check`

Commit:

```bash
git add src/features/progress/level-path.tsx src/features/progress/level-path.test.tsx 'src/app/(tabs)/parcours/[levelId]/page.tsx' src/components/exercises/exercise-runner.test.tsx
git commit -m "fix: isolate Arabic runs in level titles"
```

### Task 2: Strengthen offline unknown-route fallback

**Files:**
- Create: `src/features/offline/navigation-fallback.ts`
- Create: `src/features/offline/navigation-fallback.test.ts`
- Modify: `public/sw-v2.js`
- Modify: `src/components/navigation/service-worker-registration.tsx`
- Modify: `tests/e2e/offline.spec.ts`

**Interfaces:**
- Produces testable policy: `offlineFallbackPath({ mode, cached }): string | null` returning `/offline` only for uncached navigation.
- Changes service-worker cache name to `nuqta-v3` and registration URL to `/sw-v2.js?v=3` while retaining the public filename.

- [ ] **Step 1: Add failing policy and E2E assertions**

```ts
expect(offlineFallbackPath({ mode: "navigate", cached: false })).toBe("/offline");
expect(offlineFallbackPath({ mode: "same-origin", cached: false })).toBeNull();
```

Extend the production-mode E2E test: visit the app online and wait for service-worker control, set the context offline, navigate to `/route-qui-nexiste-pas`, and assert the offline heading/content appears rather than a Next.js 404.

- [ ] **Step 2: Run focused tests and verify RED**

Run: `npm test -- --run src/features/offline/navigation-fallback.test.ts && npx playwright test tests/e2e/offline.spec.ts --project=chromium`

Expected: helper missing and/or unknown route exposes a 404.

- [ ] **Step 3: Implement the versioned navigation policy**

In the service worker, for same-origin GET navigations:

1. try network;
2. cache successful responses;
3. if the response is 404 and `navigator` is offline/unreachable, return cached `/offline`;
4. on fetch rejection, return exact cached request/path, otherwise `/offline` for `mode === "navigate"`;
5. retain `Response.error()` for non-navigation misses.

Bump the cache name to `nuqta-v3`, precache font, icon, manifest, curriculum, and canonical audio URLs, and delete old cache keys during activation.

- [ ] **Step 4: Run unit and production offline tests and verify GREEN**

Run: `npm test -- --run src/features/offline/navigation-fallback.test.ts`

Then run the app through the existing Playwright production web server and execute: `npx playwright test tests/e2e/offline.spec.ts --project=chromium`.

- [ ] **Step 5: Verify and commit the offline subject**

Run: `npm test -- --run && npm run lint && git diff --check`

Commit:

```bash
git add src/features/offline src/components/navigation/service-worker-registration.tsx public/sw-v2.js tests/e2e/offline.spec.ts
git commit -m "fix: route unknown offline navigation to fallback"
```

### Task 3: Lazy-load handwriting code

**Files:**
- Modify: `src/components/exercises/exercise-runner.tsx`
- Modify: `src/components/exercises/exercise-runner.test.tsx`
- Create: `src/components/exercises/trace-exercise-loading.tsx`
- Modify: `tests/e2e/learning-flow.spec.ts`

**Interfaces:**
- Produces: top-level `const TraceExercise = dynamic(() => import("./trace-exercise").then((module) => module.TraceExercise), { loading: TraceExerciseLoading })`.
- Preserves the existing `TraceExercise` props and answer callback.

- [ ] **Step 1: Add a failing lazy-boundary test**

Mock only `next/dynamic` at the framework boundary to capture the configured loading component, render a non-trace exercise, and assert no `Zone de tracé` or trace loading label exists. Render a trace exercise and assert the loading component is accessible as `Chargement du tracé…` before the imported component resolves.

- [ ] **Step 2: Run the focused test and verify RED**

Run: `npm test -- --run src/components/exercises/exercise-runner.test.tsx`

Expected: trace is statically imported and no loading boundary exists.

- [ ] **Step 3: Replace the static import with `next/dynamic`**

Define the dynamic import at module top level in the client component. Keep SSR enabled unless Canvas browser access at module evaluation proves unsafe; browser APIs remain inside effects/handlers. Provide a fixed-height loading surface matching the existing canvas card to avoid layout shift.

- [ ] **Step 4: Run focused tests and verify GREEN**

Run: `npm test -- --run src/components/exercises/exercise-runner.test.tsx src/components/trace/trace-canvas.test.tsx`

- [ ] **Step 5: Build and inspect chunk separation**

Run: `npm run build`

Inspect `.next/static/chunks` and the route build manifest for a separate trace-exercise/canvas chunk. Record before/after initial route chunk totals where the manifest exposes them; the acceptance condition is that the trace module is absent from the ordinary choice-lesson initial chunk and loads when a trace exercise is reached.

- [ ] **Step 6: Run interaction E2E and commit**

Run: `npx playwright test tests/e2e/learning-flow.spec.ts tests/e2e/visual.spec.ts --project=chromium`

Commit:

```bash
git add src/components/exercises/exercise-runner.tsx src/components/exercises/exercise-runner.test.tsx src/components/exercises/trace-exercise-loading.tsx tests/e2e/learning-flow.spec.ts
git commit -m "perf: lazy-load handwriting exercises"
```

### Task 4: Full verification and visual fidelity gate

**Files:**
- Create temporarily then remove: `artifacts/qa/*.png`
- Modify only if a verified defect is found; commit under the owning subject.

**Interfaces:**
- Consumes all P1–P3 behavior; produces verification evidence only.

- [ ] **Step 1: Run complete automated gates fresh**

Run:

```powershell
npm test -- --run
npm run lint
npm run build
npx playwright test --project=chromium
```

Record exact test counts and exit codes.

- [ ] **Step 2: Start production server and probe every required asset**

Run `npm run start`, then request all 29 MP3 paths, `/icons/icon-192.png`, `/icons/icon-512.png`, and `/icons/apple-touch-icon.png`. Every response must be HTTP 200 with the expected content type and non-zero body.

- [ ] **Step 3: Browser/IAB mobile verification at 390×844**

Verify:

- `document.fonts` contains Noto Naskh Arabic;
- computed font family on Arabic course/example/choice text contains Noto Naskh Arabic;
- vocalized Arabic computed size is at least 20 px;
- a listening exercise plays and scores a selected letter;
- a ج trace exercise renders a functional canvas and pointer input enables verification;
- no horizontal overflow occurs at 390 px;
- unknown offline navigation displays the `/offline` experience.

- [ ] **Step 4: Capture and inspect visual evidence**

Capture the course, listening, and trace states at 390×844. Use `view_image` on the accepted concept `docs/design/nuqta-mobile-concept.png` and each latest implementation screenshot. Compare copy, hierarchy, Noto typography, palette, spacing/container model, controls, and responsive overflow. Remove temporary screenshots after recording the fidelity ledger.

- [ ] **Step 5: Verify desktop behavior**

At the normal browser viewport, verify the same route remains centered within the existing 430 px application shell and no controls or feedback are clipped.

- [ ] **Step 6: Confirm clean repository and atomic history**

Run: `git status --short && git log --oneline -12`

Expected: clean tree, separate subject commits, no push.

### Task 5: Deploy and verify Vercel production

**Files:**
- No tracked source files unless deployment reveals a verified production-only defect.

**Interfaces:**
- Deploys the linked project `sadcorp/nuqta-arabe`.

- [ ] **Step 1: Confirm Vercel identity and link**

Run: `npx --yes vercel@latest whoami` and inspect `.vercel/project.json` without printing secrets.

Expected: authenticated account and `nuqta-arabe` project.

- [ ] **Step 2: Deploy production**

Run: `npx --yes vercel@latest deploy --prod --yes`

Expected: deployment reaches `Ready` and aliases `https://nuqta-arabe.vercel.app`.

- [ ] **Step 3: Inspect deployment and runtime errors**

Run:

```powershell
npx --yes vercel@latest inspect https://nuqta-arabe.vercel.app
npx --yes vercel@latest logs --environment production --level error --since 1h --limit 20 --no-color
```

Expected: target `production`, status `Ready`, no application error entries.

- [ ] **Step 4: Smoke-test the public alias**

Use Browser/IAB to load the production home, a corrected lesson course, a listening exercise, and a trace exercise. Re-run representative MP3/icon HTTP requests against the alias and inspect the computed Arabic font.

- [ ] **Step 5: Final report**

List every modified file grouped by subject, exact unit/E2E/build results, asset URL checks, font computed-style evidence, mobile/desktop/offline checks, commit hashes, deployment URL/status/duration, and intentional limitations. State explicitly that no Git push was performed.
