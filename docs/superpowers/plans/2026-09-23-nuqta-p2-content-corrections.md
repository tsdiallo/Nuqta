# Nuqta P2 Content Corrections Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Apply exactly the eight audited content corrections while proving that expert-validated Arabic invariants remain unchanged.

**Architecture:** Treat the curriculum JSON as the source of truth, assert user-visible values through the parsed curriculum API, then perform narrow literal edits only. Snapshot selected protected data before editing and compare it afterward.

**Tech Stack:** JSON curriculum, Zod parser, TypeScript, Vitest.

**Spec:** `docs/superpowers/specs/2026-09-23-qa-remediation-design.md`

## Global Constraints

- Preserve the four contextual forms and vocalized names of all 28 letters.
- Preserve solar/lunar membership, lâm assimilation, tâ' marboûTah, chaddah, hamza supports, tanwîn, soukoûn, and the hamza/`ayn transliteration distinction.
- Apply the requested French/transliteration spellings exactly, including accents and apostrophes.
- Do not reformat the full JSON file or reorder curriculum records.
- Do not Git-push.

## Review Focus

- Legacy `sh` spellings may occur in answers, explanations, French fields, and distractors; every requested occurrence must become `ch` (Task 1 scans parsed leaf strings).
- The alif description must distinguish long `â` from hamza without changing its forms or vocalized name (Task 1 checks both corrected and protected fields).
- Hamzat al-waSl changes are restricted to lesson `n13u3l1`; identical-looking strings elsewhere must not be bulk-mutated (Task 1 locates the lesson by id).
- `l-moustaqîma` must be consistent in propositions, response, explanation, and French fields (Task 1 scans all leaf strings).
- Wâw and `أَنَا` occur in repeated curriculum sections; every user-visible duplicate must be corrected (Task 1 counts legacy strings globally).

---

### Task 1: Add executable curriculum audit assertions

**Files:**
- Create: `src/features/curriculum/content-audit.test.ts`
- Read: `public/data/curriculum_arabe.json`
- Read: `src/features/curriculum/schema.ts`

**Interfaces:**
- Consumes: `parseCurriculum(input): Curriculum`.
- Produces: no production API; creates a regression contract for exact curriculum content.

- [ ] **Step 1: Write failing tests for all eight corrections**

```ts
const serialized = JSON.stringify(raw);
expect(serialized).not.toMatch(/shams|shabâb|shahîd|shay'oun/);
expect(serialized).toContain("chams");
expect(serialized).toContain("chabâb");
expect(serialized).toContain("chahîd");
expect(serialized).toContain("chay'oun");
expect(serialized).toContain("Lettres 11 à 20 (ز → ف)");
expect(serialized).toContain("Lettres 21 à 28 (ق → ي)");
expect(serialized).toContain("w / oû");
expect(serialized).not.toContain("w / ou");
```

Locate alif by `letter.id`, both `أَنَا` examples, the non-attachable explanation, lesson `n13u3l1`, and every `الْمُسْتَقِيمَ` exercise. Assert the exact approved strings from the spec.

- [ ] **Step 2: Add protected-invariant assertions**

Build literal fixtures for the 28 letter ids with their `formes` and `nom_arabe` values from the pre-edit curriculum. Assert the parsed data still equals those fixtures. Assert solar and lunar arrays retain 14 unique letters each and no overlap. Assert serialized content still contains distinct hamza `'` and `ayn` `` ` `` transliterations.

- [ ] **Step 3: Run the audit test and verify RED**

Run: `npm test -- --run src/features/curriculum/content-audit.test.ts`

Expected: failures name the legacy P2 values while protected invariants pass.

### Task 2: Apply the eight narrow content edits

**Files:**
- Modify: `public/data/curriculum_arabe.json`
- Test: `src/features/curriculum/content-audit.test.ts`

**Interfaces:**
- Preserves the curriculum schema and ids.

- [ ] **Step 1: Change ش transliterations only**

Replace the requested leaf values in propositions, responses, explanations, and French fields:

```text
shams    -> chams
shabâb   -> chabâb
shahîd   -> chahîd
shay'oun -> chay'oun
```

Keep the hamza apostrophe in `chay'oun`; do not change `ayn` backticks.

- [ ] **Step 2: Correct the two grouping titles**

```text
Lettres 11 à 20 (ز → ق) -> Lettres 11 à 20 (ز → ف)
Lettres 21 à 28 (ك → ي) -> Lettres 21 à 28 (ق → ي)
```

- [ ] **Step 3: Correct alif, wâw, `أَنَا`, and non-attachables**

Use the exact alif description:

```text
voyelle longue « â » (et support de la hamza en début de mot) ; le coup de glotte est la hamza ء, enseignée plus tard
```

Replace all exact `w / ou` values with `w / oû`, all translations paired with `أَنَا` from `moi` to `je`, and the malformed phrase with:

```text
Une lettre non-attachable n'a que la forme isolée/initiale et médiane/finale (ex : د / ـد).
```

- [ ] **Step 4: Correct hamzat al-waSl only in `n13u3l1`**

Within that lesson, replace Arabic fields and matching explanation text:

```text
اَلْحَمْدُ -> الْحَمْدُ
اَللَّهُمَّ -> اللَّهُمَّ
```

- [ ] **Step 5: Harmonize the final-case reading**

For every exercise containing `الْمُسْتَقِيمَ`, use `l-moustaqîma` in the vocalized reading across propositions, response, explanation, and French fields. Preserve the Arabic spelling.

- [ ] **Step 6: Run the audit and curriculum suites and verify GREEN**

Run: `npm test -- --run src/features/curriculum/content-audit.test.ts src/features/curriculum/indexer.test.ts src/features/curriculum/lesson-content.test.ts`

Expected: all eight corrections pass and protected fixtures remain unchanged.

- [ ] **Step 7: Run exact legacy searches**

Run:

```powershell
rg -n 'shams|shabâb|shahîd|shay''oun|Lettres 11 à 20 \(ز → ق\)|Lettres 21 à 28 \(ك → ي\)|w / ou|اَلْحَمْدُ|اَللَّهُمَّ|l-moustaqîm' public/data/curriculum_arabe.json
```

Expected: no matches. Then search for each corrected literal and confirm the expected occurrences.

- [ ] **Step 8: Verify and commit the content subject**

Run: `npm test -- --run && npm run lint && git diff --check`

Commit:

```bash
git add public/data/curriculum_arabe.json src/features/curriculum/content-audit.test.ts
git commit -m "fix: apply audited Arabic content corrections"
```

### Task 3: P2 integration gate

**Files:**
- Modify only if a P2 regression is found; commit the repair with Task 2.

**Interfaces:**
- Produces no new API.

- [ ] **Step 1: Run complete tests and build**

Run: `npm test -- --run && npm run lint && npm run build`

Expected: zero failures.

- [ ] **Step 2: Inspect only intended JSON changes**

Run: `git show --stat --oneline HEAD && git show --word-diff=plain HEAD -- public/data/curriculum_arabe.json`

Expected: only the eight requested content families plus P1 canonical audio-path edits are present; no protected forms or names changed.

- [ ] **Step 3: Confirm clean state**

Run: `git status --short`

Expected: no output.
