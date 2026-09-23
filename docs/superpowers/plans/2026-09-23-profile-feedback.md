# Learner Profile and Feedback Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the fabricated homepage name with a locally persisted learner first name and add a privacy-preserving feedback composer addressed to the Nuqta owner.

**Architecture:** Upgrade the local learning snapshot from version 1 to version 2 through one repository migration, expose focused store actions, and keep all profile data inside the existing IndexedDB/memory repository. Build feedback as a pure encoded `mailto:` helper plus an accessible profile form; Nuqta never sends or stores the message remotely.

**Tech Stack:** Next.js 16 App Router, React 19, TypeScript, Zustand, Zod, idb-keyval, Vitest/Testing Library, Playwright.

**Spec:** `docs/superpowers/specs/2026-09-23-letter-learning-loop-design.md`

## Global Constraints

- Interface copy remains French and mobile-first at 360–430 px.
- The first name is optional, trimmed, limited to 40 Unicode code points, rendered as text, and stored only in the learning repository.
- Existing version-1 progress, mastery, tests, SRS cards, and preferences must survive migration exactly.
- Feedback targets `diallo.tsadou08@gmail.com` through `mailto:`; the product must never claim the email was sent.
- The feedback message is not persisted and does not include the learner name unless the learner types it into the message.
- No new runtime dependency is required.

## Review Focus

- A legacy or partially malformed version-1 snapshot must migrate without losing valid lesson progress; Task 1 pins this.
- Names containing whitespace, HTML-looking text, apostrophes, or more than 40 code points must be normalized and safely rendered; Tasks 2 and 3 pin this.
- Skipping onboarding must not show a fabricated identity or reopen the dialog every visit; Task 2 pins this.
- Feedback containing `&`, `?`, Arabic, line breaks, or emoji must remain intact after URL decoding; Task 4 pins this.
- Clipboard rejection or the absence of a mail client must keep the feedback visible and must not display “envoyé”; Task 4 pins this.

---

## File structure

- `src/features/storage/types.ts`: version-2 learning-state and gamification/profile types shared by both plans.
- `src/features/storage/repository.ts`: parse version 2 and migrate version 1 under the existing storage key.
- `src/features/progress/model.ts`: construct a complete empty version-2 snapshot.
- `src/stores/use-learning-store.ts`: profile and gamification persistence actions.
- `src/features/profile/first-name.ts`: pure name normalization.
- `src/components/profile/welcome-name-dialog.tsx`: first-run optional name capture.
- `src/components/profile/name-editor.tsx`: profile editing UI.
- `src/features/feedback/mailto.ts`: pure subject/body/URL builder.
- `src/components/profile/feedback-composer.tsx`: local form, mail launch, and clipboard fallback.
- Existing dashboard/provider/profile files only compose those focused units.

### Task 1: Version-2 local state and lossless migration

**Files:**
- Modify: `src/features/storage/types.ts`
- Modify: `src/features/progress/model.ts`
- Modify: `src/features/storage/repository.ts`
- Modify: `src/features/storage/memory-repository.ts`
- Test: `src/features/storage/repository.test.ts`
- Test: `src/stores/use-learning-store.test.ts`

**Interfaces:**
- Produces: `LearningStateV2`, `LearnerProfile`, `GamificationState`, and `SkillSummary`.
- Produces: `emptyLearningState(): LearningStateV2`.
- Consumes: the existing storage key `nuqta:learning-state:v1`; do not rename the key and strand installed users.

- [ ] **Step 1: Write migration tests that preserve a real version-1 snapshot**

Add a repository test using this input shape and assertions:

```ts
const legacy = {
  version: 1,
  startedAt: "2026-01-01T00:00:00.000Z",
  lessonProgress: { n0u1l1: { completed: true, score: 0.75, attempts: 2 } },
  levelTests: { n0: { bestScore: 0.9, passed: true } },
  mastery: { lettre_b: 0.8 },
  srsCards: {},
  preferences: { weeklyGoal: 4, motion: "reduced" },
};
const repo = createLearningRepository({
  get: async () => legacy,
  set: async () => undefined,
  del: async () => undefined,
});
const loaded = await repo.load();
expect(loaded.state).toMatchObject({
  version: 2,
  lessonProgress: legacy.lessonProgress,
  levelTests: legacy.levelTests,
  mastery: legacy.mastery,
  preferences: legacy.preferences,
  profile: { firstName: null, onboardingSeen: false },
  gamification: { xp: 0, bestCombo: 0, skills: {} },
});
```

Also add cases for a complete version-2 round trip and a malformed snapshot falling back to an empty version-2 state.

- [ ] **Step 2: Run the focused tests and verify the red state**

Run: `npm run test:run -- src/features/storage/repository.test.ts src/stores/use-learning-store.test.ts`

Expected: failures because the current state has `version: 1` and no `profile` or `gamification`.

- [ ] **Step 3: Define the version-2 types**

Replace the version-specific state type with these exact public shapes, retaining the existing progress types:

```ts
export type LetterSkill = "listen" | "trace" | "recognize" | "form" | "read";
export type SkillSummary = { correct: number; total: number };
export type LearnerProfile = { firstName: string | null; onboardingSeen: boolean };
export type GamificationState = {
  xp: number;
  bestCombo: number;
  skills: Partial<Record<LetterSkill, SkillSummary>>;
};
export type LearningStateV2 = {
  version: 2;
  startedAt: string;
  lessonProgress: Record<string, LessonProgress>;
  levelTests: Record<string, LevelTestProgress>;
  mastery: Record<string, number>;
  srsCards: Record<string, SrsCard>;
  preferences: { weeklyGoal: number; motion: "system" | "reduced" };
  profile: LearnerProfile;
  gamification: GamificationState;
};
export type LearningState = LearningStateV2;
```

Update repository/store imports from `LearningStateV1` to `LearningState`.

- [ ] **Step 4: Implement the migration and empty state**

Make `emptyLearningState()` return version 2 with the exact defaults in Step 1. In `repository.ts`, parse shared fields once, accept `version: 1 | 2`, and derive missing version-2 fields from the defaults. A successfully parsed version-1 snapshot returns `{ ...shared, version: 2, profile: fallback.profile, gamification: fallback.gamification }`.

Keep the existing key and memory fallback behavior unchanged.

- [ ] **Step 5: Run focused and full storage tests**

Run: `npm run test:run -- src/features/storage/repository.test.ts src/features/storage/export.test.ts src/stores/use-learning-store.test.ts`

Expected: all selected tests pass; exported JSON reports `version: 2`.

- [ ] **Step 6: Commit the migration**

```bash
git add src/features/storage/types.ts src/features/storage/repository.ts src/features/storage/memory-repository.ts src/features/progress/model.ts src/features/storage/repository.test.ts src/stores/use-learning-store.test.ts
git commit -m "feat: migrate learning profile state"
```

### Task 2: First-run learner-name capture

**Files:**
- Create: `src/features/profile/first-name.ts`
- Create: `src/features/profile/first-name.test.ts`
- Create: `src/components/profile/welcome-name-dialog.tsx`
- Create: `src/components/profile/welcome-name-dialog.test.tsx`
- Modify: `src/stores/use-learning-store.ts`
- Modify: `src/components/navigation/learning-provider.tsx`
- Test: `src/stores/use-learning-store.test.ts`

**Interfaces:**
- Produces: `normalizeFirstName(value: string): string | null`.
- Produces store action: `setLearnerName(firstName: string | null): Promise<void>`; this also sets `onboardingSeen: true`.
- Consumes: `LearningState.profile` from Task 1.

- [ ] **Step 1: Write failing normalization and dialog tests**

Pin these pure results:

```ts
expect(normalizeFirstName("  Aïcha  ")).toBe("Aïcha");
expect(normalizeFirstName("   ")).toBeNull();
expect([...normalizeFirstName("ا".repeat(45))!]).toHaveLength(40);
expect(normalizeFirstName("<b>Ali</b>")).toBe("<b>Ali</b>");
```

For the dialog, render it with spies, submit `Mariam`, and require `onSave("Mariam")`; click `Plus tard` and require `onSave(null)`. Confirm the raw `<b>Ali</b>` string is displayed as text in the follow-up render rather than inserted as HTML.

- [ ] **Step 2: Verify the tests fail**

Run: `npm run test:run -- src/features/profile/first-name.test.ts src/components/profile/welcome-name-dialog.test.tsx src/stores/use-learning-store.test.ts`

Expected: modules/actions do not exist.

- [ ] **Step 3: Implement name normalization and persistence**

Use code-point-safe truncation:

```ts
export function normalizeFirstName(value: string): string | null {
  const trimmed = value.trim().replace(/\s+/gu, " ");
  if (!trimmed) return null;
  return [...trimmed].slice(0, 40).join("");
}
```

Implement `setLearnerName` by hydrating first, creating `profile: { firstName: normalizeFirstName(firstName ?? ""), onboardingSeen: true }`, saving it, and updating the store.

- [ ] **Step 4: Implement and mount the welcome dialog**

Render the dialog only when `hydrated && !learning.profile.onboardingSeen`. Use a labelled `<input autoComplete="given-name" maxLength={80}>`, primary copy `Comment souhaitez-vous être appelé ?`, actions `Continuer` and `Plus tard`, and explanatory text `Votre prénom reste uniquement sur cet appareil.`

Mount it in `LearningProvider` after `children`, so every first entry path gets the same onboarding without delaying hydration.

- [ ] **Step 5: Run tests and lint**

Run: `npm run test:run -- src/features/profile/first-name.test.ts src/components/profile/welcome-name-dialog.test.tsx src/stores/use-learning-store.test.ts`

Run: `npm run lint`

Expected: both commands pass.

- [ ] **Step 6: Commit first-run personalization**

```bash
git add src/features/profile/first-name.ts src/features/profile/first-name.test.ts src/components/profile/welcome-name-dialog.tsx src/components/profile/welcome-name-dialog.test.tsx src/stores/use-learning-store.ts src/stores/use-learning-store.test.ts src/components/navigation/learning-provider.tsx
git commit -m "feat: personalize first-run greeting"
```

### Task 3: Homepage greeting and profile name editor

**Files:**
- Modify: `src/features/progress/home-dashboard.tsx`
- Create: `src/components/profile/name-editor.tsx`
- Create: `src/components/profile/name-editor.test.tsx`
- Modify: `src/components/profile/profile-dashboard.tsx`
- Test: `src/features/progress/home-dashboard.test.tsx`

**Interfaces:**
- Consumes: `learning.profile.firstName` and `setLearnerName`.
- Produces: `NameEditor({ firstName, onSave })`.

- [ ] **Step 1: Write failing greeting and editor tests**

Mock the store and assert the home heading is `Bonjour, Aïcha` when a name exists and exactly `Bonjour` when it is null. For `NameEditor`, edit `Aïcha` to `Mariam`, submit, and require `onSave("Mariam")`; clear the field and require `onSave(null)`.

- [ ] **Step 2: Run tests and verify failure**

Run: `npm run test:run -- src/features/progress/home-dashboard.test.tsx src/components/profile/name-editor.test.tsx`

Expected: hardcoded `Bonjour Thomas` fails and `NameEditor` is missing.

- [ ] **Step 3: Implement the dynamic greeting**

Render the heading from state as:

```tsx
<h1 className="font-serif text-[2rem] font-bold leading-tight">
  {firstName ? <>Bonjour, {firstName}</> : "Bonjour"}
</h1>
```

Do not use `dangerouslySetInnerHTML`.

- [ ] **Step 4: Implement the profile editor**

Create a compact `Votre prénom` section with a labelled input, `Enregistrer` button, and `Prénom mis à jour` status after the awaited save. Compose it near the top of `ProfileDashboard`, before mastery.

- [ ] **Step 5: Run the focused tests**

Run: `npm run test:run -- src/features/progress/home-dashboard.test.tsx src/components/profile/name-editor.test.tsx`

Expected: all pass, including the literal HTML-looking name rendered as text.

- [ ] **Step 6: Commit the visible profile work**

```bash
git add src/features/progress/home-dashboard.tsx src/features/progress/home-dashboard.test.tsx src/components/profile/name-editor.tsx src/components/profile/name-editor.test.tsx src/components/profile/profile-dashboard.tsx
git commit -m "feat: add editable learner greeting"
```

### Task 4: Feedback mail composer and copy fallback

**Files:**
- Create: `src/features/feedback/mailto.ts`
- Create: `src/features/feedback/mailto.test.ts`
- Create: `src/components/profile/feedback-composer.tsx`
- Create: `src/components/profile/feedback-composer.test.tsx`
- Modify: `src/components/profile/profile-dashboard.tsx`

**Interfaces:**
- Produces: `buildFeedbackMailto(input: FeedbackInput): string`.
- `FeedbackInput = { category: FeedbackCategory; message: string; replyTo?: string; page: string; version: string }`.
- Feedback categories: `Contenu`, `Exercice`, `Audio`, `Tracé`, `Problème technique`, `Autre`.

- [ ] **Step 1: Write failing URL and form tests**

Use a message containing Arabic, emoji, `&`, `?`, and a line break. Parse the returned URL and assert:

```ts
const url = new URL(buildFeedbackMailto(input));
expect(url.protocol).toBe("mailto:");
expect(url.pathname).toBe("diallo.tsadou08@gmail.com");
expect(url.searchParams.get("subject")).toBe("[Nuqta] Tracé");
expect(url.searchParams.get("body")).toContain("س & ?\nTrès utile 🙂");
expect(url.searchParams.get("body")).toContain("Réponse : test@example.com");
```

Component tests must require a nonblank message, assert the privacy note, verify the prepared `Ouvrir mon application e-mail` link has the exact encoded `mailto:` URL, stub `navigator.clipboard.writeText`, and verify clipboard rejection displays `Impossible de copier automatiquement. Sélectionnez le texte ci-dessous.` while retaining the message.

- [ ] **Step 2: Verify the tests fail**

Run: `npm run test:run -- src/features/feedback/mailto.test.ts src/components/profile/feedback-composer.test.tsx`

Expected: missing modules.

- [ ] **Step 3: Implement the pure mailto builder**

Build the body from labelled lines and use `URLSearchParams` for encoding:

```ts
const FEEDBACK_EMAIL = "diallo.tsadou08@gmail.com";
export function buildFeedbackMailto(input: FeedbackInput): string {
  const lines = [
    `Catégorie : ${input.category}`,
    `Message :\n${input.message.trim()}`,
    input.replyTo?.trim() ? `Réponse : ${input.replyTo.trim()}` : null,
    `Page : ${input.page}`,
    `Version : ${input.version}`,
  ].filter((line): line is string => Boolean(line));
  const query = new URLSearchParams({ subject: `[Nuqta] ${input.category}`, body: lines.join("\n\n") });
  return `mailto:${FEEDBACK_EMAIL}?${query.toString()}`;
}
```

- [ ] **Step 4: Implement the accessible feedback form**

Add `Donner mon avis` to the profile with a category `<select>`, required `<textarea maxLength={2000}>`, optional `<input type="email">`, the privacy note, `Préparer l’e-mail`, and `Copier le message`.

Inject only the clipboard operation for testability:

```ts
type Props = {
  page?: string;
  copyText?: (text: string) => Promise<void>;
};
```

Submitting the form stores the prepared URL in component state and reveals a normal `<a href={preparedUrl}>Ouvrir mon application e-mail</a>` plus `Copier le message`. Supporting copy is `Vérifiez le message dans votre application de messagerie, puis envoyez-le.` Never render `Message envoyé` or claim delivery.

- [ ] **Step 5: Run focused tests, lint, and build**

Run: `npm run test:run -- src/features/feedback/mailto.test.ts src/components/profile/feedback-composer.test.tsx`

Run: `npm run lint`

Run: `npm run build`

Expected: all pass.

- [ ] **Step 6: Commit feedback**

```bash
git add src/features/feedback/mailto.ts src/features/feedback/mailto.test.ts src/components/profile/feedback-composer.tsx src/components/profile/feedback-composer.test.tsx src/components/profile/profile-dashboard.tsx
git commit -m "feat: add privacy-first feedback composer"
```

### Task 5: Profile and feedback browser acceptance

**Files:**
- Create: `tests/e2e/profile-personalization.spec.ts`
- Modify: `tests/e2e/accessibility.spec.ts`

**Interfaces:**
- Consumes: the visible labels and state behavior from Tasks 2–4.
- Produces: browser regression coverage only.

- [ ] **Step 1: Add the first-run and persistence scenario**

Clear IndexedDB, reload, enter `Mariam`, and assert `Bonjour, Mariam`. Reload again and assert the dialog stays closed. Visit Profile, change the value to `Aïcha`, return home, and assert `Bonjour, Aïcha`.

- [ ] **Step 2: Add the skip and feedback scenarios**

In a separate clean context, choose `Plus tard`, reload, and assert heading `Bonjour` with no dialog. On Profile, fill a feedback message, submit the preparation form, read the `href` from the `Ouvrir mon application e-mail` link, and assert its decoded target, subject, and body. Do not click the external-protocol link during browser tests. Assert the page never contains `Message envoyé`.

- [ ] **Step 3: Run browser tests at the three mobile widths**

Run: `npx playwright test tests/e2e/profile-personalization.spec.ts tests/e2e/accessibility.spec.ts --project=chromium`

Expected: all tests pass with no serious axe violations or horizontal overflow.

- [ ] **Step 4: Run the complete plan-one gates**

Run: `npm run test:run`

Run: `npm run lint`

Run: `npm run build`

Expected: all pass.

- [ ] **Step 5: Commit browser acceptance**

```bash
git add tests/e2e/profile-personalization.spec.ts tests/e2e/accessibility.spec.ts
git commit -m "test: cover learner profile and feedback flow"
```
