# Check Every Fix After the Last Round Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Any fix after the review cap gets one read-only check round, a critical or high finding it leaves open stops for the owner, and the Review rule becomes numbered steps.

**Architecture:** Schema text only. `rules/review.md` holds the rule (rewritten as nine steps, including the check round (7) and the stop list (8)); `rules/stop-check.md` and finalize step 9 in `schema.yaml` are its callers for clearing stops; docs describe it. "Tests" are searches and CLI diffs whose expected results are fixed before the text is written (TDD: write the search, see it fail, write the text, see it pass).

**Tech Stack:** Markdown, YAML (`schema.yaml`), OpenSpec CLI, `grep`/`python3` for searches ignoring line breaks.

**Spec:** `openspec/changes/check-fix-after-last-round/` — `design.md` (Decisions 1–10, Migration Plan), `specs/artifact-and-head-review/spec.md`, `specs/review-mode-selection/spec.md`, `specs/shared-schema-rules/spec.md`; `tasks.md` is the task list this plan expands.

## Global Constraints

- Outcome names stay exactly `clean`, `capped`, `fixed after cap`, `owner cleared`.
- Head stop reasons: `stray write <files>`, `fix failed (<reason>)`, `open after check <findings>`; `<findings>` are short names joined by `; `, no comma.
- Planning stop record: `Stopped: <reason> in <artifact>`, the planning reasons being `stray write <files> by the fix of <finding>`, `fix failed (<reason>) by the fix of <finding>` and `open after check <findings>`; head: `Head review stopped: <rounds> rounds, reviewer <model>, <reason>, head <stopped sha>`.
- `<rounds>` excludes the check round; `<model>` includes it.
- Old-stop listing line, verbatim: `Cleared stop without a stop list: no check round`.
- `rules/stop-check.md` keeps verbatim: "`, cleared` means check the fix it names once against its `<artifact>`".
- `rules/review.md` keeps verbatim: "Split the cell at the first `/`", `Verdict: <n> critical, <n> high, <n> low`, "Retry a failed round once on the same reviewer.", `Reviewer for <step>:`, `fix failed (<reason>)`, "each record being compared with the one taken before the first attempt", "from these files alone in a fresh session".
- `schema.yaml` holds none of the rule's text; schema `name`, folder and `version: 6` unchanged.
- Tick `tasks.md` as you go: 1.1 after Task 1, 2.1–2.2 after Task 2, 2.3 after Task 3, 3.1 after Task 4, 3.2 after Task 5, 4.1–4.4 after Task 6. The change folder's planning files are committed by apply with its first commit (`git add openspec/changes/check-fix-after-last-round`), so later `-am` commits include the ticks.
- Docs use plain wording; no process jargon beyond the terms the schema already uses.

## Review Focus

- A session resumed after a cleared stop: the check round must get its inputs from the stop list alone (2.1, 2.3, 3.1; checked in Task 6 scenario map).
- A batched or catch-up review stopped then cleared: exactly one result line, never two (2.3; scenario map rows for review-mode-selection).
- An old stop (no stop list) cleared after the update: no check round, listing line written (2.3, 3.1; search in Task 6).
- A head stop's PR body: no stale "awaiting the owner" mark after any resolve (3.1; scenario map).
- The restructure dropping a clause of the old paragraph (Task 1 clause list vs. Task 4 table).

---

### Task 1: Baseline

**Files:**
- Create (scratch, outside the checkout; `$SCRATCH` is a fresh directory such as `$(mktemp -d)`, kept for the whole plan): `$SCRATCH/baseline/{review-rule.md,stop-check.md,finalize-step9.txt,entry-guard.txt,clauses.txt}`, `$SCRATCH/repo/` (toy repository), `$SCRATCH/repo/baseline-<step>.txt`

**Interfaces:**
- Produces: `clauses.txt` (numbered lines, one rule each, of the old Review rule paragraph and outcome values) for Task 4; `baseline-<step>.txt` for proposal, design, specs, tasks, plan, apply, finalize.

- [ ] **Step 1:** Copy `openspec/schemas/superspec/rules/review.md` lines 73–132 to `review-rule.md`, `rules/stop-check.md` to `stop-check.md`, the finalize step 9 text and the "Head review stopped:" entry-guard bullet of `schema.yaml` to their files.
- [ ] **Step 2:** Write `clauses.txt`: split the old paragraph at each sentence and each `;`-joined rule; number them. Expected: ≥ 40 lines, every sentence of lines 75–132 covered.
- [ ] **Step 3:** In `$SCRATCH/repo`: `git init`, `openspec init --tools claude --profile custom --no-animation`, copy `openspec/schemas/superspec/`, set `schema: superspec` in the toy repository's `openspec/config.yaml`, create change `toy` with `brainstorm.md`, `proposal.md`, `design.md`, `specs/toy-cap/spec.md` (one requirement, one scenario), `tasks.md` with one `- [ ] 1.1 x`, `plan.md`.
- [ ] **Step 4:** Run `openspec instructions <step> --change toy > baseline-<step>.txt` for the seven steps. Expected: `baseline-apply.txt` contains the `apply:` block and no "Cannot apply".

### Task 2: Review rule as numbered steps with the check round

**Files:**
- Modify: `openspec/schemas/superspec/rules/review.md` (Review rule section, lines 73–132; Recording lines 56–71; Planning inputs lines 134–151)

**Interfaces:**
- Consumes: `clauses.txt` (Task 1).
- Produces: the step numbers callers cite: step 7 = check round, step 8 = stop for the owner (stop list); the outcome definitions (design Decision 4).

- [ ] **Step 1: Write the failing searches** in `$SCRATCH/check-review.sh`: (a) Review rule section, after its opening sentence, is one ordered list with items `1.`–`9.`; (b) it contains `open after check`, `check round`, `stop list`, `reviewer in use`, `` `; ` ``; (c) all Global Constraints strings for `rules/review.md` are present, plus `by the fix of <finding>`; (d) Recording says the result line follows a clean check round for a stray-write or `fix failed` entry and is `owner cleared` with no check round for an `open after check` entry.
- [ ] **Step 2:** Run it. Expected: (a), (b), (d) FAIL; (c) PASS.
- [ ] **Step 3:** Rewrite the Review rule per design Decision 1 (nine steps), Decision 2–6 and tasks 2.1: step 6 ends "check its fix once" → step 7; step 7 check round (inputs: caller's inputs + stop list states + low fixes as context + owner's call after a clear; reviewer: the cell, or the fallback already in use for this review; after a clear, the reviewer the stop list records; full round, owner-left-open findings not counted (default rule of tasks 2.1); a recorded cell that cannot start after a clear is a failed round; not in `<rounds>`; nothing fixed after; lows listed, with the stop list on a stop); step 8 stop list (placed where the caller says: planning one block before the `Stopped:` entry, head the PR body's entries awaiting the owner; reviewer in use, which is the "has a stop list" test; states `fixed by you: <files>` (+commit at head), `fixed by the reviewer: <files>`, `rejected: <reason>`, `open`; head commits author's fixes before the fixer's record; after-clear `open after check` lists only check findings + reviewer) then stop record with reason, tell owner, end turn; step 9 outcomes (Decision 4). Keep every clause of `clauses.txt`.
- [ ] **Step 4:** Update Planning inputs' stop record (tasks 2.2, Decision 7: `<artifact>` from the last ` in `; for `open after check` the files the findings name else the planning files under review) and Recording (tasks 2.2 wording).
- [ ] **Step 5:** Run `check-review.sh`. Expected: all PASS.
- [ ] **Step 6: Commit** `git add openspec/schemas/superspec/rules/review.md && git commit -m "feat(schema): review rule as numbered steps with a check round after the cap"`

### Task 3: Stop check clears with the check round

**Files:**
- Modify: `openspec/schemas/superspec/rules/stop-check.md`

**Interfaces:**
- Consumes: Review rule step 7 and step 8 (Task 2).

- [ ] **Step 1: Write the failing searches** `$SCRATCH/check-stop.sh`: contains the kept sentence; the next sentence names "stray-write or `fix failed`" and "check round"; contains `open after check` with "no check round"; contains `Cleared stop without a stop list: no check round`; states that an uncleared entry wins and that only the newer cleared entry is processed (wording is the implementer's; the plan's literals are suggestions); contains `<cap> rounds, owner cleared`.
- [ ] **Step 2:** Run it. Expected: all but the kept-sentence check FAIL.
- [ ] **Step 3:** Write the additions of tasks 2.3 / design Decision 8, in the order there (scope sentence right after the kept one; cleared stray-write/`fix failed` → check round → clean: result line then replace / stop: one edit in four parts; uncleared wins; newer-only; failed check leaves entry; `open after check` clear; marks replaced on every resolve; old-stop branch).
- [ ] **Step 4:** Run it. Expected: all PASS.
- [ ] **Step 5: Commit** `git commit -am "feat(schema): stop check runs the check round after a cleared stop"`

### Task 4: Finalize step 9 and the entry guard

**Files:**
- Modify: `openspec/schemas/superspec/schema.yaml` (finalize entry guard ~lines 442–449; step 9 ~lines 558–619)

**Interfaces:**
- Consumes: Review rule steps 7–9 (Task 2).

- [ ] **Step 1: Write the failing searches** `$SCRATCH/check-finalize.sh` (ignoring line breaks): step 9 has no "after the last round or the reviewer's fix"; has `open after check`, "stop list", "start no review round", "check round", the phrase "from the last" followed by `, head `, `Head review stopped: <rounds> rounds, reviewer <model>, <reason>, head <stopped sha>` and `Cleared stop without a stop list: no check round`; entry guard has no "the fix it left uncommitted stays untouched" and its replacement covers both the fixer's and the owner's uncommitted changes (suggested wording "the fixer's or the owner's").
- [ ] **Step 2:** Run it. Expected: FAIL.
- [ ] **Step 3:** Edit step 9 and the entry guard per tasks 3.1 and design Decisions 8–9.
- [ ] **Step 4:** Run it, then `openspec schema validate superspec` from the repo root. Expected: PASS; schema valid.
- [ ] **Step 5: Commit** `git commit -am "feat(schema): head review checks fixes after the cap and stops on open findings"`

### Task 5: Docs

**Files:**
- Modify: `docs/project-layout.md`, `docs/workflow.md`, `docs/workflow-details.md`, `docs/workflow-mermaid.md`, `openspec/schemas/superspec/README.md` (Fork › Reviews), `openspec/schemas/superspec/INTEGRATION.md` (Reviewer restriction intro, line ~48)

- [ ] **Step 1:** `grep -n "check round" <each file>`. Expected: no match in any. (Done check, Step 3: each file has both "check round" and `, cleared`.)
- [ ] **Step 2:** Add the points of tasks 3.2 to each file in its own voice.
- [ ] **Step 3:** Repeat the grep. Expected: every file has both "check round" and `, cleared`.
- [ ] **Step 4: Commit** `git commit -am "docs: describe the check round after the review cap"`

### Task 6: Proof

**Files:**
- Create: `openspec/changes/check-fix-after-last-round/proof/{clauses.md,scenarios.md,search.md,instructions.md}`

- [ ] **Step 1:** `proof/clauses.md`: table clause (from `clauses.txt`) → step number, or "changed: <design decision>". Expected: no row unmapped.
- [ ] **Step 2:** `proof/scenarios.md`: every `#### Scenario:` of the three delta specs → file and sentence. Expected: no row unmapped; a gap gets a follow-up commit to the file of Tasks 2–4 before going on.
- [ ] **Step 3:** Copy the new schema folder into `$SCRATCH/repo`, rerun the seven `openspec instructions` calls (saving `new-<step>.txt`), `openspec schema validate superspec`, `openspec schemas`; diff against baselines. Expected: only `finalize` differs; apply has no "Cannot apply". Save trimmed diffs to `proof/instructions.md`.
- [ ] **Step 4:** `proof/search.md`: run `check-review.sh`, `check-stop.sh`, `check-finalize.sh` and the 4.3 searches over the `new-<step>.txt` outputs of Step 3; paste commands and results. Expected: all PASS.
- [ ] **Step 5:** `openspec validate --all` in this repository (expected: no error) and `uvx pre-commit run --all-files` if `.pre-commit-config.yaml` exists (expected: pass).
- [ ] **Step 6: Commit** `git add openspec/changes/check-fix-after-last-round/proof && git commit -m "test(schema): proof for the check round after the cap"`

After Task 6: write the receipt and verify as the `apply:` block of `openspec/schemas/superspec/schema.yaml` says (the closing line of `tasks.md`).
