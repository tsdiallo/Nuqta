# Nuqta Local-First MVP Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Construire une PWA Next.js locale et mobile-first qui rend les 14 niveaux du curriculum arabe, enregistre la progression, évalue les exercices et le tracé, planifie les révisions et fonctionne hors ligne.

**Architecture:** Le curriculum immuable est validé et indexé au chargement. Les règles de progression, scoring, tracé et SRS sont des modules TypeScript purs ; l'interface React les consomme via un store Zustand persisté dans IndexedDB. Les routes Next.js restent statiques et prêtes à recevoir ultérieurement un adaptateur Supabase.

**Tech Stack:** Next.js App Router, React, TypeScript strict, Tailwind CSS, Zod, Zustand, idb-keyval, ts-fsrs, Vitest, Testing Library, Playwright, next-pwa/Serwist selon compatibilité du Next.js installé, Lucide React.

**Spec:** `docs/superpowers/specs/2026-09-23-nuqta-local-first-design.md`

## Global Constraints

- Interface française LTR ; chaque contenu arabe porte `lang="ar"` et `dir="rtl"`.
- Le fichier fourni contient 14 niveaux, 45 unités, 47 leçons et 348 exercices ; aucun contenu pédagogique ne doit être inventé.
- Passage de niveau à `0.80` ; tracé pondéré ×2 ; rétention SRS cible `0.90`.
- Viewport prioritaire : 360 px ; toutes les cibles tactiles font au moins 48 × 48 px.
- Aucune authentification, API cloud, synchronisation ou télémétrie dans le MVP.
- Hors ligne, réduction des animations, export et réinitialisation locale sont obligatoires.
- La référence visuelle est `docs/design/nuqta-mobile-concept.png`.

## Review Focus

- JSON valide mais contenant un tableau optionnel absent : afficher le contenu restant sans crash ; test dans la tâche 2.
- IndexedDB refusé ou indisponible : passer en session mémoire et l'annoncer ; test dans la tâche 3.
- Mélange arabe/français/nombres : conserver l'ordre bidi et les harakât ; test dans la tâche 4.
- Pointer cancel, trait trop court ou deuxième doigt : ignorer proprement sans valider un tracé ; test dans la tâche 6.
- Voix arabe et réseau absents simultanément : la leçon continue avec feedback visuel ; test dans la tâche 9.

---

## Structure cible

```text
src/
  app/                         # routes et layouts Next.js
  components/
    arabic/                    # rendu Unicode/RTL
    exercises/                 # moteur et variantes d'exercice
    navigation/                # barre inférieure et en-têtes
    trace/                     # canvas et contrôles
    ui/                        # primitives locales
  features/
    curriculum/                # schémas, chargeur, index
    progress/                  # scoring, maîtrise, déblocage
    srs/                       # planification des révisions
    storage/                   # dépôt local et migrations
    audio/                     # fichiers et synthèse vocale
  stores/                      # store client composé
  styles/                      # tokens et styles globaux
  test/                        # configuration de tests
public/
  data/curriculum_arabe.json
  icons/
tests/e2e/
```

### Task 1: Socle Next.js, tests et design system

**Files:**
- Create: `package.json`, `next.config.ts`, `tsconfig.json`, `vitest.config.ts`, `playwright.config.ts`
- Create: `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/globals.css`
- Create: `src/components/ui/button.tsx`, `src/test/setup.ts`
- Test: `src/components/ui/button.test.tsx`

**Interfaces:**
- Consumes: la maquette `docs/design/nuqta-mobile-concept.png`.
- Produces: `Button(props: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" | "ghost" })` et les tokens CSS partagés.

- [ ] **Step 1: Scaffold the application and install the runtime/test dependencies**

```powershell
npx create-next-app@latest . --ts --tailwind --eslint --app --src-dir --import-alias "@/*" --use-npm
npm install zod zustand idb-keyval ts-fsrs lucide-react clsx
npm install -D vitest jsdom @testing-library/react @testing-library/jest-dom @testing-library/user-event @vitejs/plugin-react playwright @playwright/test axe-core
```

Conserver `docs/` et `.gitignore`; refuser tout écrasement de la spécification.

- [ ] **Step 2: Write the failing button accessibility test**

```tsx
// src/components/ui/button.test.tsx
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Button } from "./button";

describe("Button", () => {
  it("exposes a 48px minimum touch target", () => {
    render(<Button>Continuer</Button>);
    expect(screen.getByRole("button", { name: "Continuer" })).toHaveClass("min-h-12");
  });
});
```

- [ ] **Step 3: Run the test and verify failure**

Run: `npm test -- --run src/components/ui/button.test.tsx`  
Expected: FAIL because `Button` does not exist.

- [ ] **Step 4: Implement tokens, fonts, layout and Button**

```tsx
// src/components/ui/button.tsx
import type { ButtonHTMLAttributes } from "react";
import { clsx } from "clsx";

export function Button({ variant = "primary", className, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" | "ghost" }) {
  return <button className={clsx("min-h-12 rounded-2xl px-5 font-semibold outline-none transition focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 disabled:opacity-50", {
    "bg-ink text-paper": variant === "primary",
    "border border-line bg-surface text-ink": variant === "secondary",
    "bg-transparent text-ink": variant === "ghost",
  }, className)} {...props} />;
}
```

Définir dans `globals.css` les couleurs `paper:#F7F2E9`, `surface:#FFFCF7`, `ink:#082E4A`, `saffron:#D99B2B`, `mastery:#238F83`, `line:#DED8CE`, les espacements mobiles, le focus et `prefers-reduced-motion`. Utiliser une sans sérif système et une pile arabe Naskh locale sans requête réseau.

- [ ] **Step 5: Run quality checks**

Run: `npm test -- --run src/components/ui/button.test.tsx && npm run lint && npm run build`  
Expected: all commands PASS.

- [ ] **Step 6: Commit**

```powershell
git add package.json package-lock.json next.config.ts tsconfig.json vitest.config.ts playwright.config.ts src
git commit -m "chore: scaffold Nuqta web app"
```

### Task 2: Curriculum validé et indexé

**Files:**
- Create: `public/data/curriculum_arabe.json`
- Create: `src/features/curriculum/schema.ts`, `src/features/curriculum/indexer.ts`, `src/features/curriculum/load.ts`
- Test: `src/features/curriculum/indexer.test.ts`

**Interfaces:**
- Consumes: le fichier joint `1-curriculum_arabe.json`.
- Produces: `Curriculum`, `Level`, `Lesson`, `Exercise`, `CurriculumIndex`, `parseCurriculum(input: unknown): Curriculum`, `buildCurriculumIndex(curriculum): CurriculumIndex`.

- [ ] **Step 1: Copy the supplied curriculum without editing its Unicode content**

```powershell
Copy-Item -LiteralPath "C:\Users\sadzo\.codex\codex-remote-attachments\01a0cbc4-3410-7273-bfcb-9be4e9283e36\6AB5ACFC-C179-43A5-B825-495EC802CEBA\1-curriculum_arabe.json" -Destination "public\data\curriculum_arabe.json"
```

- [ ] **Step 2: Write failing schema/index tests**

```ts
// src/features/curriculum/indexer.test.ts
import raw from "../../../public/data/curriculum_arabe.json";
import { parseCurriculum } from "./schema";
import { buildCurriculumIndex } from "./indexer";

it("indexes the supplied curriculum exactly", () => {
  const index = buildCurriculumIndex(parseCurriculum(raw));
  expect(index.levels).toHaveLength(14);
  expect(index.lessons.size).toBe(47);
  expect(index.exercises.size).toBe(348);
});

it("accepts an exercise without optional propositions", () => {
  const copy = structuredClone(raw) as any;
  delete copy.niveaux[0].unites[0].lecons[0].exercices[0].propositions;
  expect(() => parseCurriculum(copy)).not.toThrow();
});
```

- [ ] **Step 3: Run tests and verify failure**

Run: `npm test -- --run src/features/curriculum/indexer.test.ts`  
Expected: FAIL because schema and indexer are missing.

- [ ] **Step 4: Implement discriminated exercise schemas and indexes**

```ts
// src/features/curriculum/indexer.ts
import type { Curriculum, Exercise, Lesson, Level } from "./schema";
export type CurriculumIndex = { levels: Level[]; lessons: Map<string, Lesson>; exercises: Map<string, Exercise> };
export function buildCurriculumIndex(curriculum: Curriculum): CurriculumIndex {
  const lessons = new Map<string, Lesson>();
  const exercises = new Map<string, Exercise>();
  for (const level of curriculum.niveaux) for (const unit of level.unites) for (const lesson of unit.lecons) {
    lessons.set(lesson.id, lesson);
    for (const exercise of lesson.exercices) exercises.set(exercise.id, exercise);
  }
  return { levels: curriculum.niveaux, lessons, exercises };
}
```

Dans `schema.ts`, définir les objets communs puis une union Zod des huit valeurs de `type`; garder les champs spécifiques inconnus avec `.passthrough()` et rendre optionnels `propositions`, `reponses`, `arabe` et `francais`.

- [ ] **Step 5: Add load-time diagnostics and rerun checks**

`loadCurriculum()` doit retourner `{ ok: true, curriculum, index } | { ok: false, issues }` plutôt que lever une exception dans l'UI.

Run: `npm test -- --run src/features/curriculum && npm run build`  
Expected: PASS and counts remain 14/47/348.

- [ ] **Step 6: Commit**

```powershell
git add public/data src/features/curriculum
git commit -m "feat: validate and index Arabic curriculum"
```

### Task 3: Dépôt local et progression

**Files:**
- Create: `src/features/storage/types.ts`, `src/features/storage/repository.ts`, `src/features/storage/memory-repository.ts`
- Create: `src/features/progress/model.ts`, `src/stores/use-learning-store.ts`
- Test: `src/features/storage/repository.test.ts`, `src/features/progress/model.test.ts`

**Interfaces:**
- Consumes: IDs du curriculum.
- Produces: `LearningStateV1`, `LearningRepository.load/save/export/reset`, `createLearningStore(repository)`, `getUnlockedLevelIds(state, levels)`.

- [ ] **Step 1: Write failing repository fallback and unlock tests**

```ts
it("falls back to memory when IndexedDB rejects", async () => {
  const repo = createLearningRepository({ get: async () => { throw new Error("denied"); }, set: async () => {} });
  const result = await repo.load();
  expect(result.mode).toBe("temporary");
});

it("unlocks only n0 for a fresh learner", () => {
  expect(getUnlockedLevelIds(emptyLearningState(), [{ id: "n0", prerequis: [] }, { id: "n1", prerequis: ["n0"] }] as any)).toEqual(["n0"]);
});
```

- [ ] **Step 2: Run tests and verify failure**

Run: `npm test -- --run src/features/storage src/features/progress/model.test.ts`  
Expected: FAIL with missing exports.

- [ ] **Step 3: Implement versioned state and repository**

```ts
export type LearningStateV1 = {
  version: 1;
  startedAt: string;
  lessonProgress: Record<string, { completed: boolean; score: number; attempts: number }>;
  levelTests: Record<string, { bestScore: number; passed: boolean }>;
  mastery: Record<string, number>;
  preferences: { weeklyGoal: number; motion: "system" | "reduced" };
};
```

Le dépôt IndexedDB encapsule `idb-keyval`; après une erreur il délègue au dépôt mémoire et expose `mode:"temporary"`. Les mises à jour Zustand doivent persister une copie sérialisable après chaque action métier.

- [ ] **Step 4: Implement progress selectors and actions**

Ajouter `recordAttempt`, `completeLesson`, `recordLevelTest`, `setPreference` et les sélecteurs `getOverallMastery`, `getWeakContentIds`, `getNextLessonId`, `getUnlockedLevelIds`.

- [ ] **Step 5: Rerun tests**

Run: `npm test -- --run src/features/storage src/features/progress`  
Expected: PASS including fallback and prerequisite chain.

- [ ] **Step 6: Commit**

```powershell
git add src/features/storage src/features/progress src/stores
git commit -m "feat: persist local learning progress"
```

### Task 4: App shell, accueil et parcours

**Files:**
- Create: `src/components/arabic/arabic-text.tsx`
- Create: `src/components/navigation/bottom-nav.tsx`, `src/components/navigation/app-shell.tsx`
- Create: `src/app/(tabs)/layout.tsx`, `src/app/(tabs)/page.tsx`, `src/app/(tabs)/parcours/page.tsx`
- Create: `src/features/progress/level-path.tsx`
- Test: `src/components/arabic/arabic-text.test.tsx`, `src/features/progress/level-path.test.tsx`

**Interfaces:**
- Consumes: curriculum index and learning-store selectors.
- Produces: `ArabicText`, `BottomNav`, `LevelPath`, `/` and `/parcours`.

- [ ] **Step 1: Write failing bidi and locked-level tests**

```tsx
it("isolates vocalized Arabic from French chrome", () => {
  render(<ArabicText>السَّلَامُ ١</ArabicText>);
  const text = screen.getByText("السَّلَامُ ١");
  expect(text).toHaveAttribute("lang", "ar");
  expect(text).toHaveAttribute("dir", "rtl");
});

it("marks a level locked when its prerequisite is not passed", () => {
  render(<LevelPath levels={levels} unlockedIds={["n0"]} progress={{}} />);
  expect(screen.getByRole("link", { name: /niveau 1/i })).toHaveAttribute("aria-disabled", "true");
});
```

- [ ] **Step 2: Run tests and verify failure**

Run: `npm test -- --run src/components/arabic src/features/progress/level-path.test.tsx`  
Expected: FAIL with missing components.

- [ ] **Step 3: Implement ArabicText and navigation primitives**

```tsx
export function ArabicText({ as: Tag = "bdi", className, children }: { as?: "span" | "bdi" | "p" | "div"; className?: string; children: React.ReactNode }) {
  return <Tag dir="rtl" lang="ar" className={`font-arabic leading-[1.8] ${className ?? ""}`}>{children}</Tag>;
}
```

`BottomNav` doit utiliser Accueil, Parcours, Révisions et Profil, `aria-current="page"`, icônes Lucide cohérentes et une zone sûre iOS.

- [ ] **Step 4: Build the validated home and learning path**

Reproduire la hiérarchie de la maquette : en-tête Nuqta, salutation, action Continuer, maîtrise, prochaine révision et état hors ligne. Le parcours affiche une ligne verticale ouverte, sans wrapper de carte global, avec états verrouillé/disponible/en cours/maîtrisé.

- [ ] **Step 5: Verify at mobile widths**

Run: `npm test -- --run src/components src/features/progress/level-path.test.tsx && npm run build`  
Expected: PASS; no horizontal overflow at 360 px in browser responsive mode.

- [ ] **Step 6: Commit**

```powershell
git add src/app src/components src/features/progress/level-path.tsx
git commit -m "feat: add home and curriculum path"
```

### Task 5: Moteur d'exercices et boucle de rattrapage

**Files:**
- Create: `src/components/exercises/exercise-runner.tsx`, `choice-exercise.tsx`, `matching-exercise.tsx`, `composition-exercise.tsx`
- Create: `src/features/progress/scoring.ts`
- Create: `src/app/lecon/[lessonId]/page.tsx`
- Test: `src/components/exercises/exercise-runner.test.tsx`, `src/features/progress/scoring.test.ts`

**Interfaces:**
- Consumes: `Exercise`, store `recordAttempt`.
- Produces: `ExerciseRunner({ exercises, onComplete })`, `scoreExercise(exercise, answer): ExerciseResult`.

- [ ] **Step 1: Write failing answer and recovery-loop tests**

```tsx
it("shows the supplied explanation after a wrong answer and retries it", async () => {
  const user = userEvent.setup();
  render(<ExerciseRunner exercises={[fixtureQcm]} onComplete={vi.fn()} />);
  await user.click(screen.getByRole("button", { name: "24" }));
  expect(screen.getByText(fixtureQcm.explication)).toBeVisible();
  await user.click(screen.getByRole("button", { name: /continuer/i }));
  expect(screen.getByText(fixtureQcm.question)).toBeVisible();
});
```

- [ ] **Step 2: Run tests and verify failure**

Run: `npm test -- --run src/components/exercises src/features/progress/scoring.test.ts`  
Expected: FAIL because runner/scoring are absent.

- [ ] **Step 3: Implement normalized scoring**

```ts
export type ExerciseResult = { correct: boolean; points: number; weight: number; errorTags: string[] };
export function scoreExercise(exercise: Exercise, answer: unknown): ExerciseResult {
  const correct = normalizeAnswer(answer) === normalizeAnswer(exercise.reponse ?? exercise.reponses);
  return { correct, points: correct ? 1 : 0, weight: exercise.type === "tracage" ? 2 : 1, errorTags: correct ? [] : [`exercise:${exercise.id}`] };
}
```

Ne jamais normaliser les lettres arabes en supprimant leurs harakât. La normalisation ne concerne que les espaces de bordure et la casse latine.

- [ ] **Step 4: Implement renderers for all non-trace types**

`qcm`, `lecture`, `reconnaissance`, `ecoute_audio` et `formes_contextuelles` partagent `ChoiceExercise`; `appariement` utilise deux listes sélectionnables ; `composition` utilise des jetons réordonnables avec boutons accessibles. Les champs manquants déclenchent un état pédagogique indisponible et un bouton pour passer, jamais un crash.

- [ ] **Step 5: Run tests and build**

Run: `npm test -- --run src/components/exercises src/features/progress && npm run build`  
Expected: PASS for wrong/correct/retry and all eight type dispatches except trace delegated to Task 6.

- [ ] **Step 6: Commit**

```powershell
git add src/components/exercises src/features/progress/scoring.ts src/app/lecon
git commit -m "feat: add curriculum exercise engine"
```

### Task 6: Tracé tactile et évaluation tolérante

**Files:**
- Create: `src/features/trace/geometry.ts`, `src/features/trace/evaluate.ts`, `src/features/trace/reference.ts`
- Create: `src/components/trace/trace-canvas.tsx`, `src/components/exercises/trace-exercise.tsx`
- Test: `src/features/trace/evaluate.test.ts`, `src/components/trace/trace-canvas.test.tsx`

**Interfaces:**
- Consumes: description de tracé et points de référence éditoriaux.
- Produces: `Point`, `Stroke`, `normalizeStroke`, `evaluateTrace`, `TraceCanvas`.

- [ ] **Step 1: Write failing geometry and pointer-safety tests**

```ts
it("scores a translated and scaled stroke as similar", () => {
  const result = evaluateTrace([line(10, 10, 10, 100)], [line(0.5, 0, 0.5, 1)]);
  expect(result.score).toBeGreaterThan(0.8);
});

it("rejects a cancelled, very short, or secondary-pointer stroke", () => {
  expect(acceptStroke({ durationMs: 50, points: [{x:0,y:0},{x:1,y:1}], isPrimary: true, cancelled: false })).toBe(false);
  expect(acceptStroke({ durationMs: 200, points: longLine, isPrimary: false, cancelled: false })).toBe(false);
  expect(acceptStroke({ durationMs: 200, points: longLine, isPrimary: true, cancelled: true })).toBe(false);
});
```

- [ ] **Step 2: Run tests and verify failure**

Run: `npm test -- --run src/features/trace src/components/trace`  
Expected: FAIL with missing trace functions.

- [ ] **Step 3: Implement capture and normalization**

Utiliser `PointerEvent`, `setPointerCapture`, `touch-action:none`, un seul pointeur primaire, rejet `<80ms`, rééchantillonnage à 48 points et normalisation dans un carré unité. Conserver les traits bruts dans l'état local uniquement.

- [ ] **Step 4: Implement DTW score and beginner feedback**

```ts
export type TraceEvaluation = { score: number; passed: boolean; reversed: boolean; missingStrokes: number };
export function evaluateTrace(input: Stroke[], reference: Stroke[], threshold = 0.62): TraceEvaluation {
  const forward = compareStrokeSets(input, reference);
  const reverse = compareStrokeSets(input.map(reverseStroke), reference);
  const score = Math.max(0, 1 - forward.distance - forward.orderPenalty);
  return { score, passed: score >= threshold, reversed: reverse.distance + 0.08 < forward.distance, missingStrokes: Math.max(0, reference.length - input.length) };
}
```

Afficher une instruction ciblée pour sens inversé, trait manquant ou trajectoire éloignée. Étiqueter les références dérivées du texte comme « guide proposé ».

- [ ] **Step 5: Run tests and verify canvas controls**

Run: `npm test -- --run src/features/trace src/components/trace src/components/exercises/trace-exercise.test.tsx`  
Expected: PASS for mouse, touch-like pointer, cancel, undo, clear and tolerance.

- [ ] **Step 6: Commit**

```powershell
git add src/features/trace src/components/trace src/components/exercises
git commit -m "feat: add guided Arabic tracing"
```

### Task 7: Tests de niveau et déblocage

**Files:**
- Create: `src/features/progress/level-test.ts`, `src/components/exercises/level-test-runner.tsx`
- Create: `src/app/test/[levelId]/page.tsx`, `src/app/test/[levelId]/resultat/page.tsx`
- Test: `src/features/progress/level-test.test.ts`, `src/components/exercises/level-test-runner.test.tsx`

**Interfaces:**
- Consumes: `test_de_passage`, exercises and `ExerciseResult`.
- Produces: `buildLevelTest(level, seed)`, `calculateLevelScore(results)`, `PASS_THRESHOLD`.

- [ ] **Step 1: Write failing deterministic selection and weighted score tests**

```ts
it("passes at exactly 80 percent with trace weighted twice", () => {
  const results = [{ points: 1, weight: 2 }, { points: 1, weight: 1 }, { points: 1, weight: 1 }, { points: 0, weight: 1 }];
  expect(calculateLevelScore(results)).toEqual({ score: 0.8, passed: true });
});

it("selects only declared exercise types", () => {
  expect(buildLevelTest(levelFixture, "attempt-1").every(e => levelFixture.test_de_passage.types.includes(e.type))).toBe(true);
});
```

- [ ] **Step 2: Run tests and verify failure**

Run: `npm test -- --run src/features/progress/level-test.test.ts`  
Expected: FAIL with missing functions.

- [ ] **Step 3: Implement deterministic test building and scoring**

Sélectionner jusqu'à `nombre_questions` via un mélange déterministe seedé par l'identifiant de tentative. Si le contenu compatible est insuffisant, réutiliser les questions sans doublon jusqu'à épuisement puis afficher le nombre réel.

- [ ] **Step 4: Implement test UI and targeted result**

Le résultat affiche score, seuil, réussite/échec, notions faibles et deux actions : poursuivre si réussi, réviser les erreurs sinon. `recordLevelTest` déverrouille le niveau suivant uniquement lorsque `passed` est vrai.

- [ ] **Step 5: Run tests**

Run: `npm test -- --run src/features/progress src/components/exercises/level-test-runner.test.tsx`  
Expected: PASS at 0.80 and FAIL at 0.799.

- [ ] **Step 6: Commit**

```powershell
git add src/features/progress src/components/exercises/level-test-runner.tsx src/app/test
git commit -m "feat: add level tests and unlocking"
```

### Task 8: Répétition espacée locale

**Files:**
- Create: `src/features/srs/model.ts`, `src/features/srs/scheduler.ts`
- Create: `src/app/(tabs)/revisions/page.tsx`, `src/components/exercises/review-card.tsx`
- Modify: `src/features/storage/types.ts`, `src/stores/use-learning-store.ts`
- Test: `src/features/srs/scheduler.test.ts`, `src/components/exercises/review-card.test.tsx`

**Interfaces:**
- Consumes: error tags and mastery attempts.
- Produces: `SrsCard`, `createOrStrengthenCard`, `reviewCard(card, rating, now)`, `getDueCards`.

- [ ] **Step 1: Write failing due-card tests with fixed time**

```ts
it("creates an error card due now and schedules a good review later", () => {
  const now = new Date("2026-09-23T08:00:00Z");
  const card = createOrStrengthenCard(undefined, { contentId: "lettre_b", contentType: "letter" }, now);
  expect(getDueCards([card], now)).toHaveLength(1);
  const reviewed = reviewCard(card, "good", now);
  expect(new Date(reviewed.due).getTime()).toBeGreaterThan(now.getTime());
});
```

- [ ] **Step 2: Run test and verify failure**

Run: `npm test -- --run src/features/srs`  
Expected: FAIL with missing scheduler.

- [ ] **Step 3: Wrap ts-fsrs behind stable domain functions**

```ts
export type ReviewRating = "again" | "hard" | "good" | "easy";
export type SrsCard = { id: string; contentId: string; contentType: "letter" | "exercise"; due: string; stability: number; difficulty: number; state: number; reps: number; lapses: number };
```

Configurer la rétention désirée à `0.90`. Ne jamais importer `ts-fsrs` depuis les composants React ; seule `scheduler.ts` dépend de la bibliothèque.

- [ ] **Step 4: Implement the calm review queue**

La page affiche le nombre dû sans urgence, le contenu de la carte, les quatre évaluations explicites et l'état vide « Rien à réviser pour le moment ». Une réponse de leçon erronée appelle `createOrStrengthenCard`.

- [ ] **Step 5: Run tests with golden fixed dates**

Run: `npm test -- --run src/features/srs src/components/exercises/review-card.test.tsx`  
Expected: PASS independent of local timezone.

- [ ] **Step 6: Commit**

```powershell
git add src/features/srs src/features/storage src/stores src/app/\(tabs\)/revisions src/components/exercises/review-card.tsx
git commit -m "feat: add local spaced repetition"
```

### Task 9: Audio robuste et PWA hors ligne

**Files:**
- Create: `src/features/audio/player.ts`, `src/components/arabic/audio-button.tsx`
- Create: `public/manifest.webmanifest`, `public/sw.ts`, `src/app/offline/page.tsx`
- Modify: `next.config.ts`, `src/app/layout.tsx`
- Test: `src/features/audio/player.test.ts`, `src/components/arabic/audio-button.test.tsx`

**Interfaces:**
- Consumes: audio slugs and Arabic text.
- Produces: `speakArabic`, `resolveArabicVoice`, installable manifest and offline shell.

- [ ] **Step 1: Write failing unavailable-audio test**

```tsx
it("keeps the lesson usable when offline and no Arabic voice exists", async () => {
  const speakArabic = vi.fn().mockResolvedValue({ ok: false, reason: "voice-unavailable" });
  render(<AudioButton text="بَ" slug="audio/lettres/ba.mp3" speak={speakArabic} />);
  await userEvent.click(screen.getByRole("button", { name: /écouter/i }));
  expect(await screen.findByText(/audio indisponible/i)).toBeVisible();
  expect(screen.getByRole("button", { name: /continuer/i })).toBeEnabled();
});
```

- [ ] **Step 2: Run tests and verify failure**

Run: `npm test -- --run src/features/audio src/components/arabic/audio-button.test.tsx`  
Expected: FAIL with missing audio adapter.

- [ ] **Step 3: Implement file-first, speech-second audio**

`speakArabic` tente le slug local, puis attend `voiceschanged` avec un timeout de 1 seconde et choisit une voix dont `lang` commence par `ar`. Retourner un résultat discriminé ; ne jamais bloquer l'exercice.

- [ ] **Step 4: Add manifest and service worker**

Le manifeste définit `name:"Nuqta"`, `short_name:"Nuqta"`, `display:"standalone"`, `start_url:"/"`, `background_color:"#F7F2E9"`, `theme_color:"#082E4A"`. Précacher shell, curriculum et icônes ; utiliser cache-first pour les assets immuables et network-first avec repli pour les routes.

- [ ] **Step 5: Verify offline build**

Run: `npm test -- --run src/features/audio src/components/arabic && npm run build`  
Then: serve production build, load once, set browser offline, reload `/parcours`.  
Expected: route and curriculum render; audio failure remains non-blocking.

- [ ] **Step 6: Commit**

```powershell
git add next.config.ts public src/features/audio src/components/arabic src/app/layout.tsx src/app/offline
git commit -m "feat: enable offline learning and resilient audio"
```

### Task 10: Profil, export et réinitialisation

**Files:**
- Create: `src/app/(tabs)/profil/page.tsx`, `src/features/storage/export.ts`
- Create: `src/components/profile/data-controls.tsx`, `src/components/profile/mastery-summary.tsx`
- Test: `src/features/storage/export.test.ts`, `src/components/profile/data-controls.test.tsx`

**Interfaces:**
- Consumes: `LearningRepository`, mastery selectors.
- Produces: `serializeLearningExport(state)`, confirmed reset flow.

- [ ] **Step 1: Write failing export and reset-confirmation tests**

```ts
it("exports a versioned, parseable snapshot", () => {
  const json = serializeLearningExport(emptyLearningState());
  expect(JSON.parse(json)).toMatchObject({ version: 1, lessonProgress: {}, levelTests: {} });
});

it("does not reset before explicit confirmation", async () => {
  const reset = vi.fn();
  render(<DataControls onReset={reset} onExport={vi.fn()} />);
  await userEvent.click(screen.getByRole("button", { name: /réinitialiser/i }));
  expect(reset).not.toHaveBeenCalled();
});
```

- [ ] **Step 2: Run tests and verify failure**

Run: `npm test -- --run src/features/storage/export.test.ts src/components/profile`  
Expected: FAIL with missing functions/components.

- [ ] **Step 3: Implement deterministic export and safe reset**

L'export contient version, date d'export, progression, tests, maîtrise, cartes SRS et préférences ; il exclut toute donnée volatile de session. La confirmation nomme les données supprimées et offre Annuler/Réinitialiser.

- [ ] **Step 4: Build profile summaries**

Afficher maîtrise globale, lettres faibles, objectif hebdomadaire, mode de stockage local/temporaire, export et reset. Ne pas afficher de statistiques fictives lorsque le profil est neuf.

- [ ] **Step 5: Run tests**

Run: `npm test -- --run src/features/storage src/components/profile && npm run build`  
Expected: PASS; cancel preserves data and confirm clears all user state.

- [ ] **Step 6: Commit**

```powershell
git add src/app/\(tabs\)/profil src/features/storage src/components/profile
git commit -m "feat: add private local profile controls"
```

### Task 11: Recette E2E, accessibilité et fidélité visuelle

**Files:**
- Create: `tests/e2e/learning-flow.spec.ts`, `tests/e2e/offline.spec.ts`, `tests/e2e/accessibility.spec.ts`
- Modify: composants/styles révélés par la recette
- Create temporarily then remove: `artifacts/qa/*`

**Interfaces:**
- Consumes: l'application complète.
- Produces: preuve automatisée du parcours principal et captures 360/390/430.

- [ ] **Step 1: Write the failing critical-path E2E test**

```ts
test("learn, recover, pass, review and persist", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Continuer" }).click();
  await page.getByRole("button", { name: /mauvaise réponse fixture/i }).click();
  await expect(page.getByText(/bonne réponse est/i)).toBeVisible();
  await page.reload();
  await expect(page.getByText(/reprendre la leçon/i)).toBeVisible();
});
```

Adapter les libellés à la première fixture réelle du JSON, sans sélecteurs CSS fragiles.

- [ ] **Step 2: Run E2E and record genuine failures**

Run: `npx playwright test tests/e2e/learning-flow.spec.ts --project=chromium`  
Expected: initial FAIL until fixtures, routes and persistence are aligned.

- [ ] **Step 3: Add full journeys and accessibility assertions**

Tester première leçon, erreur puis correction, tracé souris, score 80 %, déblocage, carte due, rechargement, export/reset et mode hors ligne. Injecter Axe sur chaque écran principal et échouer sur violations `serious` ou `critical`.

- [ ] **Step 4: Capture native mobile screenshots**

Run Chromium at 360×800, 390×844 and 430×932. Capture Accueil, Parcours, QCM and Tracé to `artifacts/qa/`. Compare directly with `docs/design/nuqta-mobile-concept.png` for palette, hierarchy, spacing, typography, touch targets, navigation and absence of overflow.

- [ ] **Step 5: Fix every material mismatch and rerun the complete suite**

Run: `npm test -- --run && npm run lint && npm run build && npx playwright test`  
Expected: all PASS, no console errors, no horizontal overflow, no inaccessible locked links, offline reload succeeds.

- [ ] **Step 6: Inspect concept and implementation with view_image, then remove QA artifacts**

Ouvrir la référence et la dernière capture 390×844 avec `view_image`. Vérifier au moins : couleurs, ordre visuel, copie au-dessus de la ligne de flottaison, composant Continuer, progression, navigation, QCM et canvas. Supprimer `artifacts/qa/` après validation si ces captures ne sont pas demandées comme livrables.

- [ ] **Step 7: Final commit**

```powershell
git add src tests package.json package-lock.json playwright.config.ts
git commit -m "test: verify Nuqta mobile learning journey"
git status --short
```

Le statut final doit être propre et l'historique doit contenir un commit indépendant par tâche.

