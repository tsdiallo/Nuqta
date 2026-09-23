# Nuqta letter-learning loop design

Date: 2026-09-23  
Status: approved in chat, pending written-spec review

## Purpose

Turn Nuqta's 28-letter curriculum into a complete, visible learning loop rather than a course followed mainly by simple multiple-choice questions. A learner must discover a letter, hear it, trace it, recognize it, identify its contextual form, read it inside a vocalized word, and finish with a varied scored challenge.

The work also personalizes the local experience with the learner's first name and adds an in-app feedback composer addressed to `diallo.tsadou08@gmail.com`.

## Product roadmap and scope

This specification covers the 28 Arabic letters only.

- Current release: complete and gamify the learning loop for all 28 letters.
- V2: add Arabic digits `٠–٩` with the same learning loop.
- V3: add Quran learning, surah by surah and verse by verse, with listening, reading, repetition, and a verified French translation sourced from reliable online resources.

Digits and Quran content are explicitly out of scope for this implementation. Existing expert-validated letter forms, vocalized names, grammar rules, and transliteration distinctions remain immutable.

## Existing system findings

- Nuqta already has course slides, scored exercises, local progress, spaced repetition, letter audio, and a pointer-driven trace canvas.
- Trace exercises exist for 25 curriculum entries across 14 of 47 lessons, but tracing is hidden inside the generic exercise queue and is not a guaranteed, visible step for each of the 28 letters.
- The current lesson transition is only `course` to `practice`; it does not communicate a pedagogical sequence.
- Listening options have deterministic variation, but the overall exercise order and answer placement do not produce a genuinely new session.
- The exercise footer reports correctness, but there is no dedicated end-of-session celebration or skill breakdown.
- The homepage hardcodes `Bonjour Thomas`.
- The local state has no learner identity, XP, streak, or per-skill result model.
- The profile has no feedback entry point.

## Learning-loop design

Every letter group uses the same ordered competency model:

1. **Discover** — show the letter, vocalized name, pronunciation, attachment behavior, four validated contextual forms, and an existing vocalized example.
2. **Listen** — play the canonical audio and ask the learner to identify the letter from shuffled, unambiguous choices.
3. **Trace** — display an explicit handwriting step with a visible guide, finger/pointer input, undo, clear, replay when an editorial trajectory exists, tolerant evaluation, and a retry path.
4. **Recognize** — find the letter in isolation or inside an existing vocalized example.
5. **Choose the form** — select the initial, medial, final, or isolated form required by a highlighted position. Non-connecting letters use only linguistically valid options.
6. **Read** — identify the letter or sound inside a short existing vocalized word.
7. **Final challenge** — answer a short mixed set drawn from the preceding competencies.
8. **Result** — see the score, earned XP, correct-answer count, practiced skills, and mistakes scheduled for review.

A multi-letter lesson interleaves competencies so that learners do not receive a long uninterrupted block of tracing exercises. A wrong item returns later in the session with its choices reshuffled. The original expert-validated content remains the source of truth; generated tasks may compose that content but must not invent new Arabic spellings or forms.

## Exercise generation and randomization

Add a pure session builder that accepts a lesson, a random-number source, and the desired session size. It produces a queue of typed learning steps.

The builder:

- guarantees a visible trace step for every letter taught by the lesson;
- derives recognition, reading, and contextual-form tasks from the lesson's validated letters and examples;
- retains curated curriculum exercises where they add unique explanations or grammar coverage;
- removes duplicate prompts and ambiguous distractors;
- shuffles the exercise queue within pedagogical constraints;
- independently shuffles every answer list;
- never relies on array position for correctness;
- supports an injected seeded random source in tests and normal nondeterministic randomness in the app;
- appends failed questions later rather than immediately repeating them.

The session runner exposes its current phase and skill, instead of presenting every item as an undifferentiated QCM.

## Tracing experience

Tracing becomes a named stage in the lesson header and appears in the session timeline. The canvas continues to use validated editorial strokes where available and the existing glyph-mask fallback elsewhere.

Each trace screen contains:

- the target letter and contextual label;
- a concise French instruction;
- the guide canvas sized for 360–430 px devices;
- undo, clear, and replay controls;
- immediate guidance for missing strokes, reversed direction where known, or excessive distance from the guide;
- a retry action that does not consume a life or block the lesson.

Trace scoring remains tolerant and educational rather than pretending to perform calligraphic handwriting recognition.

## Gamification and completion

The app uses encouraging progression without a blocking lives system.

- A top progress rail shows the current learning stage and total session progress.
- Consecutive correct answers increase a visible in-session combo.
- Correct scored exercises award XP; retried items award a reduced amount so repetition remains useful without encouraging farming.
- A dedicated result screen reports total score, XP earned, best combo, skills practiced, and mistakes sent to spaced repetition.
- Completion has an explicit primary action to continue to the next lesson and a secondary action to retry the current challenge.
- Motion is restrained and respects the existing reduced-motion preference.

XP and combo are motivational indicators only. They do not replace the existing mastery score or level-unlocking requirements.

## Learner name and local profile

On the first hydrated visit, show a lightweight welcome step asking for a first name. The learner may skip it; the neutral fallback is `Bonjour` rather than a fabricated name.

The normalized first name is stored only in the existing local learning repository, displayed as `Bonjour, <prénom>` on the homepage, and editable from the profile. Input is trimmed, length-limited, rendered as plain text, and never sent to the feedback email unless the learner explicitly includes it in the message.

Existing `LearningStateV1` data migrates without progress loss to a new version containing:

- optional learner profile data;
- cumulative XP;
- best combo or equivalent lightweight achievement state;
- per-skill outcome summaries needed by the result screen.

The repository continues to work in persistent and temporary storage modes.

## Feedback composer

Add `Donner mon avis` to the profile. It opens an in-app form with:

- a feedback category;
- a required message;
- an optional reply-to address;
- a short privacy note explaining that Nuqta does not store the message.

Submitting prepares a `mailto:` URL addressed to `diallo.tsadou08@gmail.com`, with an encoded subject and body containing the selected category, message, optional reply address, application version, and current page. The user's mail application performs the actual send.

The form also provides `Copier le message` so feedback is not lost if no mail client is configured. It must never claim that the message was sent; the success copy states only that the mail application was opened or the content was copied.

## Component and data boundaries

The implementation keeps units focused:

- `session-builder`: pure derivation, deduplication, constraints, and shuffle;
- `learning-session`: phase navigation, retries, combo, XP, and completion;
- skill exercise components: listening, tracing, recognition, contextual form, and reading;
- `session-result`: summary and next actions;
- profile state migration and learner-name editor;
- feedback composer and pure mailto construction helper.

Curriculum content remains separate from session state. UI components consume a typed session-step interface and do not reach into raw JSON.

## Error handling

- If audio playback fails, retain the existing Arabic speech-synthesis fallback and keep the question answerable.
- If a lesson cannot generate an unambiguous task for a competency, keep the valid curated exercises and report the missing coverage during automated validation rather than shipping a broken choice.
- If canvas APIs are unavailable, present a clear retry/non-scored fallback without marking the trace correct.
- If local storage is unavailable, retain the name and session state for the current temporary session.
- If a mail client does not open, the feedback remains visible and copyable.
- Session refresh or navigation never corrupts already persisted lesson progress.

## Testing strategy

All behavior changes use red-green-refactor TDD.

1. Pure unit tests:
   - session generation covers all 28 letters and required competencies;
   - seeded shuffling changes ordering without losing or duplicating answers;
   - contextual forms remain exactly those in the validated curriculum;
   - XP, combo, retries, and completion scoring;
   - state migration preserves existing progress;
   - mailto encoding and optional fields.
2. Component tests:
   - first-run name capture, skip, and profile editing;
   - explicit stage navigation;
   - trace retry and feedback;
   - shuffled answer rendering;
   - result screen and next/retry actions;
   - feedback validation, mail launch, and copy fallback.
3. Curriculum coverage tests:
   - each of the 28 letters receives discover, listen, trace, recognize, contextual-form, and read coverage when data permits;
   - generated Arabic values are members or exact compositions of validated curriculum values;
   - protected linguistic invariants from the QA remediation remain green.
4. Browser tests at 360, 390, and 430 px:
   - complete one representative letter flow from discovery to result;
   - draw on the canvas with pointer input;
   - verify a failed item returns later with a different option order;
   - verify the homepage greeting and profile edit persist after reload;
   - verify feedback creates the expected mailto target without claiming delivery;
   - verify no horizontal overflow, clipped feedback footer, or unreadable Arabic.
5. Release gates:
   - full Vitest suite;
   - ESLint;
   - production Next.js build;
   - full Playwright suite;
   - production deployment and public mobile smoke test.

## Delivery strategy

Implementation uses atomic commits by subject:

1. migrate local learning state and add learner profile;
2. add deterministic session generation and competency coverage;
3. implement the staged lesson runner and visible tracing;
4. add randomized challenges and result gamification;
5. add the feedback composer;
6. add full browser coverage and release verification.

No remote push or production deployment occurs until the implementation and verification gates pass and the user authorizes the release step.

## Completion criteria

The change is complete when every one of the 28 letters participates in the designed learning loop, tracing is an explicit and reachable stage, session and answer ordering vary safely, a dedicated result screen closes the lesson, existing learners retain their progress, the homepage uses the locally configured first name, feedback can be prepared for the requested address, and all automated and mobile browser gates pass without altering protected Arabic content.
