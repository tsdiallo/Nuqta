# Nuqta QA remediation design

Date: 2026-09-23  
Status: approved in chat, pending written-spec review

## Purpose

Correct the audited production defects in Nuqta without changing Arabic content already validated by an Arabic-speaking expert. The work must preserve the current mobile-first visual system, French interface, Arabic RTL rendering, local-first learning state, and PWA behavior.

## Scope and priorities

Implementation follows the requested order: P1 blockers, P2 exact content corrections, then P3 secondary fixes. Each subject is committed separately. The final verified source is deployed to the existing Vercel project, but no Git push is performed without explicit user confirmation.

The following content is immutable during this mission:

- the four contextual forms of the 28 letters;
- vocalized letter names;
- the solar/lunar letter classification and lâm assimilation;
- tâ' marboûTah, chaddah, hamza supports, tanwîn, and soukoûn rules;
- the transliteration distinction between hamza `'` and `ayn` `` ` ``.

## Existing system findings

- `Noto Naskh Arabic` is named in CSS but no font resource is loaded.
- The curriculum refers to 35 distinct audio paths, but `public/audio` is absent. A Web Speech fallback already exists.
- Audio-choice generation exists for `ecoute_audio`, but lessons with one listening exercise cannot produce distractors and fall back to an ungraded placeholder.
- A pointer-driven canvas and trajectory scorer already exist. Only ب, ت, and ث have editorial reference strokes; 22 of 25 trace exercises therefore show a preparation placeholder.
- The manifest references only the existing SVG icon.
- The service worker has a network/cache fallback, but unknown offline navigation needs an explicit `/offline` response and a cache version bump.
- Skipped exercises already display `Exercice non noté`; this behavior needs regression coverage rather than redesign.

## Design

### 1. Arabic font and semantic rendering

Store an official Noto Naskh Arabic WOFF2 asset inside the repository and load it with `next/font/local` from the root layout. Expose the generated variable as the source of the Tailwind `font-arabic` family.

`ArabicText` remains the single primitive for Arabic strings. It keeps `dir="rtl"` and `lang="ar"`, applies the loaded font, and establishes a minimum readable size of 20 px for vocalized text. Mixed French/Arabic strings are split into semantic segments: Arabic runs use `ArabicText`/`bdi`, French runs keep the interface font. The vocalized example line in the lesson course is changed from a single `dir="auto"` paragraph to segmented content.

Automated browser validation checks that `document.fonts` contains the Noto face and that computed styles on an Arabic sample use it.

### 2. Letter audio and listening exercises

Generate one static MP3 for each of the 28 Arabic letters with an Arabic TTS voice. Use safe ASCII filenames and normalize every letter/exercise audio reference in the curriculum to those canonical files. Retain `speechSynthesis` as a fallback for playback failure and for arbitrary vocalized examples that do not have a static asset.

The listening exercise obtains its choices from the current lesson's known letters first, then other listening answers as needed. The correct answer and unique distractors are normalized independently of display text. Every `ecoute_audio` exercise must render at least two choices, call the normal scoring path, and never use the ungraded placeholder.

Static-asset tests validate all referenced audio paths exist and are non-empty. Browser tests request representative and enumerated audio URLs and require HTTP 200.

### 3. Handwriting trace coverage

Keep the existing normalized reference trajectories for ب, ت, and ث unchanged. For every other trace exercise, render the target Arabic glyph in Noto Naskh Arabic as a translucent canvas guide and evaluate the captured pointer trajectory against a tolerant glyph mask. The evaluation measures proximity to the glyph, useful drawn distance, and broad coverage; it does not invent an unverified stroke order.

Pointer capture, touch prevention, undo, clear, replay, and the existing scored result contract stay intact. All 25 trace exercises must render a functional `<canvas>` and a scoreable verification button. There must be no trace-preparation or continue-without-grading branch for curriculum trace exercises.

Pure scoring utilities receive unit tests. Component tests cover pointer input, fallback guide selection, and result submission. Mobile E2E verifies a non-ب/ت/ث lesson exposes and accepts canvas interaction.

### 4. PWA icons

Rasterize the existing Nuqta mark without visual redesign into:

- `/icons/icon-192.png` (192×192);
- `/icons/icon-512.png` (512×512);
- `/icons/apple-touch-icon.png` (180×180).

The manifest references the 192 and 512 PNG files, including a maskable 512 entry. Root metadata references the Apple touch icon. The service-worker shell caches the PNG assets. Asset tests check dimensions and non-empty PNG signatures; HTTP tests require 200.

### 5. Exact content corrections

Only the requested values are edited:

1. All ش transliterations use `ch`: `chams`, `chabâb`, `chahîd`, `chay'oun` and their matching answers/explanations.
2. Group titles become `Lettres 11 à 20 (ز → ف)` and `Lettres 21 à 28 (ق → ي)`.
3. Alif description becomes: `voyelle longue « â » (et support de la hamza en début de mot) ; le coup de glotte est la hamza ء, enseignée plus tard`.
4. Wâw transliteration becomes `w / oû` everywhere.
5. The translation of `أَنَا` becomes `je` everywhere.
6. The non-attachable explanation uses `isolée/initiale` and `médiane/finale`.
7. Lesson `n13u3l1` uses `الْحَمْدُ` and `اللَّهُمَّ` in Arabic fields and explanations.
8. The vocalized final-case reading is consistently `l-moustaqîma`.

A curriculum test asserts the corrected literals and asserts the forbidden legacy literals are absent. Existing schema and expert-validated invariants remain green.

### 6. Secondary behavior and performance

- Preserve and test skipped feedback as `Exercice non noté`, never `Bonne réponse !`.
- Segment mixed Arabic/French level titles with `<bdi>`/`ArabicText` rather than rendering the complete mixed string as one French text node.
- Enforce a 20 px minimum for vocalized Arabic content through the shared primitive.
- Change the service worker so an offline navigation with no exact cached route returns `/offline`; bump its cache and registration URL so clients receive the update.
- Dynamically import the trace exercise/canvas module so ordinary reading and choice lessons do not include that code in their initial client chunk. Validate with the production build output and route interaction.

## Error handling

- If a static MP3 cannot play, playback immediately falls back to an installed Arabic Web Speech voice. If neither is available, a French status message keeps the exercise usable.
- If a generated audio file is missing at build/test time, validation fails rather than silently shipping a broken path.
- Canvas APIs are guarded for unsupported/test environments. A visible Arabic guide and normal controls remain; unsupported critical paths produce a clear, non-success state.
- Service-worker failures never block application hydration.

## Testing strategy

All behavior changes follow red-green-refactor TDD.

1. Unit/component tests:
   - Arabic font semantics and mixed-script segmentation;
   - audio path normalization and listening choices;
   - glyph-trace evaluation and canvas fallback;
   - skipped feedback;
   - curriculum literals and immutable-content guards.
2. Static asset validation:
   - 28 canonical MP3 files, non-empty and referenced;
   - PNG signatures and exact dimensions.
3. E2E/browser validation at 390×844 and a desktop viewport:
   - loaded/computed Arabic font;
   - audio and icon HTTP 200;
   - interactive, scored listening question;
   - functional canvas on an unsupported-today letter lesson;
   - offline unknown-route fallback;
   - no horizontal overflow and readable harakat.
4. Full gates:
   - unit test suite;
   - ESLint;
   - production Next.js build;
   - Playwright suite;
   - Vercel production deploy and public smoke test.

## Commit sequence

1. `fix: load and apply Arabic font`
2. `fix: provide letter audio and scored listening`
3. `fix: support tracing across letter lessons`
4. `fix: add installable PWA icons`
5. `fix: apply audited Arabic content corrections`
6. `fix: strengthen offline navigation fallback`
7. `perf: lazy-load handwriting exercises`

Test files are committed with the subject they protect. Deployment-generated local configuration remains ignored. No Git push is part of this mission.

## Completion criteria

The mission is complete only when the full local verification gates pass, the repository is clean, all audited resource URLs return 200, the public Vercel deployment is `Ready`, and a browser smoke test confirms font, listening, tracing, and offline/PWA behavior. The final report lists every modified file, each verification command and result, deployment URL, and any intentional limitation.
