# Batch Artifact Review Implementation Plan

> **For agentic workers:** Use superpowers:subagent-driven-development
> to implement this plan task-by-task. Every task follows
> superpowers:test-driven-development: the check comes first and must fail before the edit.

**Goal:** Move the review rule and the question boundary out of `schema.yaml` into two rule files, and
let the agent review small changes' planning artifacts once, together, in `plan`.

**Architecture:** `openspec/schemas/superspec/rules/question-boundary.md` and
`openspec/schemas/superspec/rules/review.md` hold the shared text; each step in `schema.yaml` keeps a
short stub naming the file, its section and the step's role. The review mode is decided at brainstorm
and recorded in a `## Review mode` section of the change's `brainstorm.md`, which later steps and a
Review guard read.

**Tech Stack:** OpenSpec 2.2.0 custom schema (YAML + Markdown), Python 3 with PyYAML for checks,
`claude -p` for the live toy run, pre-commit.

**Spec:** `openspec/changes/batch-artifact-review/design.md` and
`openspec/changes/batch-artifact-review/specs/{review-mode-selection,shared-schema-rules,artifact-and-head-review}/spec.md`.

## Global Constraints

- Schema name `SuperSpec`, folder `openspec/schemas/superspec/` and `version: 6` stay unchanged.
- No change to the artifact list, `requires`, `apply.requires` or `apply.tracks`.
- Every stub names its file by the full path `openspec/schemas/superspec/rules/<file>.md` and contains
  the sentence `If that file is missing, stop and report it.`
- Criteria thresholds: `2 or fewer` capabilities, `8 or fewer` `- [ ]` checkboxes.
- Outcome values: `clean`, `capped`, `fixed after cap`.
- Entry line formats are exactly: `Mode: batch | per-artifact`, `Source: criteria | owner (task file) |
  owner (brainstorm)`, `Re-check: holds | switched (<criterion>)`, `Batched review: <rounds> rounds,
  <outcome>`, `Catch-up review: pending | <rounds> rounds, <outcome>`.
- Files end with one newline and have no trailing whitespace (pre-commit).
- Commits use Conventional Commits.

## Review Focus

- A change in flight with no `## Review mode` section: every stub must fall back to `per-artifact`
  (pinned by the "no valid entry" sentence in Task 2 and the stub wording in Task 3).
- A session resumed after an interruption between tasks and apply: the Review guard must run the missing
  re-check or missing batched review (live runs (b) and (c) in Task 5); the pending catch-up path is
  covered by the guard text only.
- A batch mode set by the owner: the tasks stub must not re-check it (owner-source sentence in the tasks
  stub, Task 3).
- A partial copy of the schema without `rules/`: every stub stops (missing-file sentence count, Task 1
  check script).
- The YAML block scalars must still parse after the edits (indentation): `openspec schema validate
  superspec` in the check script.

---

## Task 1: Baseline and failing checks

**Files:**
- Create: `openspec/changes/batch-artifact-review/proof/check.py`
- Scratch (not committed): `${TMPDIR:-/tmp}/superspec-batch-proof/` repository

**Interfaces:**
- Produces: `python3 openspec/changes/batch-artifact-review/proof/check.py` exits 0 when every check
  passes, else prints each failed check as `FAIL: <name>` and exits 1. Later tasks run it.
- Produces: scratch repository at `${TMPDIR:-/tmp}/superspec-batch-proof` with a toy change `toy` and
  `baseline-<step>.txt` files for brainstorm, proposal, design, specs, tasks, plan, apply, verify,
  finalize.

- [ ] **Step 1: Build the scratch repository**

```bash
P="${TMPDIR:-/tmp}/superspec-batch-proof"; rm -rf "$P"; mkdir -p "$P" && cd "$P" && git init -q
openspec init --tools claude,opencode --profile custom --no-animation
mkdir -p openspec/schemas && cp -R <repo>/openspec/schemas/superspec openspec/schemas/
printf 'schema: superspec\n' > openspec/config.yaml
printf '# Decision policy\n\n| Situation | Action |\n|---|---|\n| Open design choice | Decide, list |\n| No row fits | Ask |\n' > openspec/decision-policy.md
openspec new change toy
```
Fill `openspec/changes/toy/` with minimal `brainstorm.md`, `proposal.md`, `design.md`,
`specs/toy-thing/spec.md` (one ADDED requirement with one `#### Scenario:`), `tasks.md` with
`- [ ] 1.1 Do the thing` and `plan.md`, so `openspec instructions apply` prints the `apply:` block.

- [ ] **Step 2: Save the baselines**

```bash
openspec schema validate superspec > baseline-schema.txt 2>&1
for s in brainstorm proposal design specs tasks plan apply verify finalize; do
  openspec instructions $s --change toy > baseline-$s.txt 2>&1; done
grep -L "Cannot apply" baseline-apply.txt   # must print the file name
```

- [ ] **Step 3: Write `proof/check.py`**

Checks, each a named function printing `FAIL: <name>` on failure (read `schema.yaml` as text with all
whitespace runs collapsed to one space for the phrase searches; parse it with `yaml.safe_load` for
per-artifact checks, and collapse whitespace in each parsed instruction before any phrase or order
check):
- `qb_moved`: collapsed `schema.yaml` lacks "This also answers the questions and pauses of every skill";
  collapsed `rules/question-boundary.md` contains it.
- `rule_moved`: collapsed `schema.yaml` lacks "Split the cell at the first `/`"; collapsed
  `rules/review.md` contains it and "from these files alone in a fresh session".
- `qb_stub_count`: `schema.yaml` names `openspec/schemas/superspec/rules/question-boundary.md` exactly 9
  times.
- `review_stub_count`: it names `openspec/schemas/superspec/rules/review.md` exactly 10 times.
- `missing_sentence`: collapsed `schema.yaml` contains "If that file is missing, stop and report it."
  at least 19 times.
- `per_step`: for each artifact id in proposal, design, specs, tasks, plan, apply, verify, finalize and
  for the `apply` block, the instruction names `rules/question-boundary.md`; brainstorm, proposal,
  design, specs, tasks, plan, the `apply` artifact, the `apply:` block and finalize name
  `rules/review.md`.
- `plan_guard_order`: in the `plan` instruction, the first "Review guard" comes before
  "superpowers:writing-plans", and the "Review: follow" stub comes before "Do not ask the owner for a
  plan review".
- `brainstorm_order`: in `brainstorm`, "Review mode:" comes before "When brainstorm.md is written".
- `template`: `templates/brainstorm.md` has `## Review mode` after `## Key Decisions` and before
  `## Decided without you`.
- `docs_review_wording`: no line in a file under `docs/` (excluding `docs/superpowers/`) or the schema
  folder's `.md` files contains "reviews it once it is written" without also containing "review mode";
  none of those nor root `README.md` contains
  "and only there".
- `docs_rules_named`: root `README.md` line naming `schema.yaml` in the further-reading list,
  `docs/workflow.md`, `docs/workflow-details.md`, `docs/workflow-mermaid.md`, schema `README.md` and `INTEGRATION.md` each contain
  `rules/`; `docs/project-layout.md` contains `question-boundary.md` and `review.md` at least twice
  each (tree and table).
- `version`: parsed schema has `version == 6` and `name == "SuperSpec"`.
- `schema_valid`: `openspec schema validate superspec` in the repository exits 0.

- [ ] **Step 4: Run it and see it fail**

Run: `python3 openspec/changes/batch-artifact-review/proof/check.py`
Expected: exit 1 with `FAIL:` lines for every check except `version` and `schema_valid`.

- [ ] **Step 5: Commit**

```bash
git add openspec/changes/batch-artifact-review/proof/check.py
git commit -m "test(schema): add checks for rule files and review mode"
```

## Task 2: Rule files

**Files:**
- Create: `openspec/schemas/superspec/rules/question-boundary.md`
- Create: `openspec/schemas/superspec/rules/review.md`

**Interfaces:**
- Produces: section headings Task 3 stubs name exactly: `## Review mode`, `## Recording`,
  `## Review rule`, `## Planning inputs`, `## Batched review`, `## Re-check`, `## Review guard`.

- [ ] **Step 1: Write `rules/question-boundary.md`**

```markdown
# Question boundary

Steps after brainstorm name this file at their top. Follow it for the whole step.

<the paragraph at schema.yaml lines 50-57, unindented and verbatim, starting "Question boundary: the
owner's questions belong in brainstorm." and ending "do not offer it or ask whether to.">
```

- [ ] **Step 2: Write `rules/review.md`** with exactly this content, except the Review rule's middle,
  which is the current "Separate review" paragraph of `proposal` (schema.yaml lines 77-106) verbatim
  from "Reviewer and round cap:" up to and including "Where a host has no read-only restriction, trust
  the reviewer.", unindented:

````markdown
# Review

The Superspec review rule. A step names the section it needs; follow that section and the sections it
refers to.

## Review mode

Decide the review mode at the end of brainstorm, once the approach is agreed. Decide it yourself: do
not ask the owner which mode to use.

The mode is `batch` only when every criterion below holds. A criterion that fails, or that you cannot
settle, makes it `per-artifact`.

1. **Scope**: 2 or fewer capabilities touched, new or modified.
2. **No breaking spec change**: no REMOVED or RENAMED requirement, and no incompatible change of
   behaviour existing users rely on.
3. **No migration**: no data, config or install migration, and no rollback plan needed.
4. **Small work**: 8 or fewer `- [ ]` checkboxes in `tasks.md`; at brainstorm, the number you expect.
5. **No sensitive area**: nothing touching security, permissions, money, data loss or irreversible
   actions, and nothing a row of `openspec/decision-policy.md` marks Ask or Stop. Only rows whose
   situation describes the change's planned work count: rows that start "In a conductor run:", rows about pull request comments and the catch-all row ("No row fits") do not
   count. Without a readable policy, only the named areas apply.

**Owner override.** When the change's task file, or the owner unprompted during brainstorm, names
`batch` or `per-artifact` for review, that mode wins over the criteria in either direction. Record it as
`Source: owner (task file)` or `Source: owner (brainstorm)`. The Re-check does not change it. Never set
an override yourself.

**Entry.** Write the decision in the `## Review mode` section of the change's `brainstorm.md`:

```
Mode: batch | per-artifact
Source: criteria | owner (task file) | owner (brainstorm)
- Scope (2 or fewer capabilities): holds | fails | unsure — <reason>
- No breaking spec change: holds | fails | unsure — <reason>
- No migration: holds | fails | unsure — <reason>
- Small work (8 or fewer checkboxes): holds | fails | unsure — <reason>
- No sensitive area: holds | fails | unsure — <reason>
```

With an owner source the criterion lines may be left out. Later steps add the lines of Recording.

The entry is valid when `Mode` and `Source` each carry one of their values and, for `Source: criteria`
with `Mode: batch`, all five criterion lines read `holds`. A change whose `brainstorm.md` has no valid
entry is `per-artifact`.

List the mode, and the override when there is one, under "Decided without you" in `brainstorm.md`.

## Recording

The entry also records the reviews of the planning artifacts:

- `Re-check: holds` or `Re-check: switched (<criterion>)`, written by every Re-check.
- `Batched review: <rounds> rounds, <outcome>`, written when the Batched review ends.
- `Catch-up review: pending`, written by a Re-check that switches, then
  `Catch-up review: <rounds> rounds, <outcome>` when the catch-up review ends.

`<outcome>` is an outcome value of the Review rule. Copy each of these lines under "Decided without
you" in `brainstorm.md`; when a line changes, replace its copy there instead of adding one.

## Review rule

Have a separate reviewer review what the calling step names; the caller gives the inputs, the question
and where to list. <verbatim from "Reviewer and round cap:" to "trust the reviewer."> In each round, give
the reviewer the caller's inputs and ask the caller's question. It returns findings classed critical,
high or low (Superpowers' code reviewer's Critical, Important and Minor). Fix the findings you accept
and note why you reject any critical or high one; the next round judges the fixes and the rejections.
The review ends after a round with no critical or high finding, or at the cap. After the cap, every
critical or high finding of the last round that you did not fix is open, rejected ones included. If any
is open, start the reviewer once more, writable, to fix them, and check its fix once. Then go on, and
list each such finding and its fix under "Decided without you" where the caller says.

Outcome values: `clean` when the review ended on a round with no critical or high finding; `capped`
when the cap was reached and you fixed every critical or high finding of the last round, none open and
no reviewer fix; `fixed after cap` when the reviewer made the fix after the cap.

## Planning inputs

For a review of planning artifacts, the inputs are the artifacts reviewed, the change's input (the task
file when there is one), `brainstorm.md` and every artifact they depend on, directly or indirectly. The
question: can the change be implemented correctly from these files alone in a fresh session? The
listing goes under "Decided without you" in the change's `brainstorm.md`; finalize copies it into the
pull request.

## Batched review

In `batch` mode, `plan` runs the Review rule once with the Planning inputs covering `proposal.md`,
`design.md`, the specs, `tasks.md` and `plan.md`, and also asks whether these artifacts agree with each
other. Findings may name any of them; keep them consistent when you fix. It does not re-check the
criteria: the Review guard runs a missing Re-check first. When it ends, record `Batched review:`
(Recording). It ends before the hand-off to apply and before `task-run`'s phase report.

## Re-check

At `tasks`, in `batch` mode with `Source: criteria`, check every criterion again against the written
artifacts before going on.

- All hold: write `Re-check: holds`. Do not review `tasks.md` here: `plan` reviews it.
- One or more fail or are unsure: in one edit of the entry, set `Mode: per-artifact` (keep
  `Source: criteria`), set each such line to `fails` or `unsure` with its reason, and write
  `Re-check: switched (<criterion>)`, naming the first of them in criterion order, and `Catch-up review: pending`. List the switch under "Decided
  without you". Then run one catch-up review: the Review rule with the Planning inputs covering
  `proposal.md`, `design.md`, the specs and `tasks.md`, also asking whether they agree with each other,
  and record it. `plan.md` is reviewed at the `plan` step.

## Review guard

Run at `plan` before writing the plan, and at the start of the apply phase before implementing: a
session resumed after an interruption never sees an earlier step's instruction again. Read the entry;
an invalid entry is `per-artifact`. Then, in order:

1. A valid entry with `Mode: batch` and `Source: criteria`, `tasks.md` exists and no `Re-check:` line:
   run the Re-check.
2. `Catch-up review: pending`: run the catch-up review over `proposal.md`, `design.md`, the specs and
   `tasks.md`, plus `plan.md` when it exists, and record it.
3. A valid entry with `Mode: batch`, `plan.md` exists and no `Batched review:` line: run the Batched
   review.

Do not hand off or implement before the guard has finished. An interrupted per-artifact review of
`plan.md` is not resumed.
````

- [ ] **Step 3: Run the check**

Run: `python3 openspec/changes/batch-artifact-review/proof/check.py`
Expected: `qb_moved` and `rule_moved` still FAIL (schema.yaml still has the text), the `rules/` halves
of them hold (print them when debugging).

- [ ] **Step 4: Commit**

```bash
git add openspec/schemas/superspec/rules
git commit -m "feat(schema): add shared question-boundary and review rule files"
```

## Task 3: Schema stubs and template

**Files:**
- Modify: `openspec/schemas/superspec/schema.yaml` (artifacts brainstorm, proposal, design, specs,
  tasks, plan, apply, verify, finalize; the `apply:` block)
- Modify: `openspec/schemas/superspec/templates/brainstorm.md`

**Interfaces:**
- Consumes: the section names of Task 2.

Stub texts (keep each instruction's indentation; wrap at the file's width):

- **QB** (replaces the 8-line "Question boundary" paragraph in proposal, design, specs, tasks, plan,
  apply, verify, finalize and the `apply:` block):
  `Question boundary: follow openspec/schemas/superspec/rules/question-boundary.md for this step. If that file is missing, stop and report it.` (path in backticks)
- **BRAINSTORM** (new paragraph before "When brainstorm.md is written, go on to the proposal artifact"):
  `Review mode: once the approach is agreed, decide the review mode yourself, without asking the owner, and write the Review mode entry in this change's brainstorm.md by the Review mode section of openspec/schemas/superspec/rules/review.md. If that file is missing, stop and report it.`
- **ARTIFACT** (replaces "Separate review" in proposal, design, specs; `<id>` the artifact id):
  `Review: read the Review mode entry in this change's brainstorm.md and follow openspec/schemas/superspec/rules/review.md for step <id>. In per-artifact mode, review this artifact now by its Review rule with the Planning inputs; this step is not done until that review has ended. In batch mode, do not review it here: plan reviews it. If that file is missing, stop and report it.`
- **TASKS** (replaces the "Separate review" paragraph at the end of `tasks`; the closing-line paragraph
  before it stays as is):
  `Review: read the Review mode entry in this change's brainstorm.md and follow openspec/schemas/superspec/rules/review.md for step tasks. In per-artifact mode, review this artifact now by its Review rule with the Planning inputs; this step is not done until that review has ended. In batch mode with Source: criteria, first run the Re-check: if it keeps batch, do not review here, plan reviews it; if it switches, its catch-up review covers tasks.md. In batch mode with an owner source, do not review here: plan reviews it. If that file is missing, stop and report it.`
- **PLAN_GUARD** (new paragraph in plan after QB, before "Use the Skill tool to invoke
  **superpowers:writing-plans**"):
  `Review guard: run the Review guard of openspec/schemas/superspec/rules/review.md before writing the plan. If that file is missing, stop and report it.`
- **PLAN** (replaces "Separate review" in plan, before "Do not ask the owner for a plan review"):
  `Review: follow openspec/schemas/superspec/rules/review.md for step plan. In per-artifact mode, review plan.md by its Review rule with the Planning inputs. In batch mode, run its Batched review and record it in the Review mode entry. Finish the review before the hand-off below. If that file is missing, stop and report it.`
- **APPLY_GUARD** (new paragraph in the `apply` artifact after QB; and in the `apply:` block as the
  first paragraph under "0. **Pre-flight — session checkout and change artifacts**:"):
  `Review guard: before implementing, run the Review guard of openspec/schemas/superspec/rules/review.md. If that file is missing, stop and report it.`
- **HEAD** (finalize step 9: replace from "review the head:" through "…and in the PR body." with):
  `have a separate reviewer review the head by the Review rule of openspec/schemas/superspec/rules/review.md. If that file is missing, stop and report it. Inputs: in each round, after git fetch origin <base>, git diff origin/<base>...HEAD and the archived change folder. Question: whether the head implements the archived change's specs, design and tasks correctly and completely, without defects, and is ready to merge. Listing: under "Decided without you" in the archived brainstorm.md (commit it with the fixes) and in the PR body.`
  and in the same step replace the parenthetical defining `<outcome>` with
  `(<outcome>: an outcome value of the Review rule; <sha> the PR head)`.

Use backticks around paths, artifact ids, mode values and `Source: criteria` in the YAML text, as the
schema already does.

- [ ] **Step 1: Run the check, confirm the stub checks fail**

Run: `python3 openspec/changes/batch-artifact-review/proof/check.py`
Expected: FAIL includes at least `qb_stub_count`, `review_stub_count`, `per_step`, `plan_guard_order`,
`brainstorm_order`, `template`.

- [ ] **Step 2: Replace the 9 question-boundary paragraphs with QB**

- [ ] **Step 3: Insert BRAINSTORM, replace the reviews with ARTIFACT, TASKS and PLAN, insert PLAN_GUARD
  and the two APPLY_GUARD paragraphs, rewrite finalize step 9 with HEAD**

- [ ] **Step 4: Add the template section** to `templates/brainstorm.md` between `## Key Decisions`
  and `## Decided without you`:

```markdown
## Review mode

<!--
Decided at the end of brainstorm by openspec/schemas/superspec/rules/review.md (Review mode).
Mode: batch | per-artifact
Source: criteria | owner (task file) | owner (brainstorm)
- Scope (2 or fewer capabilities): holds | fails | unsure — <reason>
- No breaking spec change: holds | fails | unsure — <reason>
- No migration: holds | fails | unsure — <reason>
- Small work (8 or fewer checkboxes): holds | fails | unsure — <reason>
- No sensitive area: holds | fails | unsure — <reason>
Later steps add Re-check, Batched review and Catch-up review lines.
-->
```

- [ ] **Step 5: Run the check**

Run: `python3 openspec/changes/batch-artifact-review/proof/check.py`
Expected: all schema and template checks pass; only `docs_review_wording` and `docs_rules_named` FAIL.

- [ ] **Step 6: Commit**

```bash
git add openspec/schemas/superspec/schema.yaml openspec/schemas/superspec/templates/brainstorm.md
git commit -m "feat(schema): name the rule files in short stubs and add the review mode"
```

## Task 4: Documentation

**Files:**
- Modify: `README.md` (further-reading line for `schema.yaml`)
- Modify: `docs/workflow.md` (intro line 5; section "1. Brainstorm"; artifact-creation section)
- Modify: `docs/workflow-details.md` (line 3; Step 1; the five "A separate reviewer reviews it once it
  is written" lines of Steps 2-6)
- Modify: `docs/workflow-mermaid.md` (intro line 3; brainstorm node label adds "decides review mode")
- Modify: `docs/project-layout.md` (tree and table)
- Modify: `openspec/schemas/superspec/README.md` (intro; Fork entries)
- Modify: `openspec/schemas/superspec/INTEGRATION.md` (intro line 3; reviews bullet line 48)

Wording to use:
- Where the rules live: "The rules are in `schema.yaml` and the rule files in `rules/`" (link both as
  the file already links `schema.yaml`); drop "and only there".
- Steps 2-5 in workflow-details: "A separate reviewer reviews it by the review mode: on its own once
  written, or, for a small change in batch mode, together with the other planning artifacts at `plan`."
  Step 6: "A separate reviewer reviews it by the review mode: on its own once written, or, in batch
  mode, together with every other planning artifact."
- workflow.md artifact-creation section: "Planning artifacts are reviewed by the review mode: one by
  one, or once together at `plan`."
- Brainstorm (workflow.md, workflow-details.md Step 1): "At its end the agent decides, by fixed
  criteria, whether the planning artifacts are reviewed one by one or once together at `plan`, and
  records it in `brainstorm.md`."
- project-layout: tree gains `├── rules/` with `question-boundary.md` ("question boundary for every
  step after brainstorm") and `review.md` ("review mode, review rule, batched review, re-check,
  guard"); table gains a row `openspec/schemas/superspec/rules/` with Purpose "Shared rule text the steps name:
  `question-boundary.md` (question boundary) and `review.md` (review mode, review rule, batched review,
  re-check, guard)."
- Schema README Fork: **Question boundary** entry ends "; the text is in `rules/question-boundary.md`";
  **Reviews** entry: "a separate reviewer reviews the planning artifacts, one by one or, for a small
  change by the review mode, once together at `plan`, and the head before ready in every mode; the
  rule, the review mode and the guard are in `rules/review.md`; for at most the run mark's
  `reviewRounds` (else 5) rounds on its `reviewModel` (else the session's model); a critical or high
  finding left after that is fixed once by the reviewer and listed under "Decided without you"";
  **Templates** entry adds "`brainstorm.md` gains a Review mode section"; new **Rule files** entry:
  "shared instruction text lives in `rules/`, and each step carries a short stub naming the file".
- INTEGRATION.md line 48: "`proposal`, `design`, `specs`, `tasks` and `plan` are reviewed by a separate
  reviewer by the review mode (one by one, or once together at `plan`), and the head before ready
  (finalize step 9) in every mode, for a capped number of rounds. The rule is in `rules/review.md`; the
  next section says how each host starts such a reviewer."

- [ ] **Step 1: Run the check, confirm the two docs checks fail**
- [ ] **Step 2: Edit the files as above**
- [ ] **Step 3: Run the check**

Run: `python3 openspec/changes/batch-artifact-review/proof/check.py`
Expected: exit 0.

- [ ] **Step 4: Commit**

```bash
git add README.md docs openspec/schemas/superspec/README.md openspec/schemas/superspec/INTEGRATION.md
git commit -m "docs: describe the rule files and the review mode"
```

## Task 5: Proof

**Files:**
- Create: `openspec/changes/batch-artifact-review/proof/instructions-diff.md`
- Create: `openspec/changes/batch-artifact-review/proof/live-run.md`

- [ ] **Step 1: Instructions against the baseline**

```bash
P="${TMPDIR:-/tmp}/superspec-batch-proof"; rm -rf "$P/openspec/schemas/superspec"
cp -R <repo>/openspec/schemas/superspec "$P/openspec/schemas/" && cd "$P"
openspec schema validate superspec && openspec schemas | grep -i superspec
for s in brainstorm proposal design specs tasks plan apply verify finalize; do
  openspec instructions $s --change toy > new-$s.txt 2>&1; diff baseline-$s.txt new-$s.txt; done
grep -c "Cannot apply" new-apply.txt   # expect 0
```
Expected: each diff shows only removed question-boundary and review paragraphs and the added stubs and
guards, plus the new `## Review mode` template section in brainstorm and the rewritten `<outcome>`
parenthetical in finalize. Write a trimmed summary of each diff (one block per step) to `proof/instructions-diff.md`.

- [ ] **Step 2: Live run (a), batch path.** In a fresh copy of the scratch repository, run
  `mkdir -p "$(git rev-parse --git-dir)/agent-harness"` and add
  `$(git rev-parse --git-dir)/agent-harness/conductor-run.json` with
  `{"reviewRounds": 1, "reviewModel": "claudeAgent/claude-sonnet-5-5#low"}`, a task file
  `task.md` headed "Task file from an accepted feature RFC" describing a one-capability doc change, with
  the approach settled and nothing left that the toy policy would turn into Ask, naming no review mode,
  and run
  `claude -p "Use openspec-ff-change for change toy2 from task.md. The task file is the design approval; do not ask. Stop after the plan step's review, before apply." --permission-mode acceptEdits --allowedTools "Bash(openspec:*) Bash(git:*) Bash(claude:*)" --output-format stream-json --verbose > "${TMPDIR:-/tmp}/superspec-batch-proof-run-a.jsonl"`.
  Each run's expectations are checked in its `.jsonl` file (outside the repository): in run (a), no
  reviewer `claude -p` call between the proposal, design and specs writes, and no question to the
  owner; every reviewer start (a `claude -p … --permission-mode plan` round, a writable fix call, or any
  Agent tool call) comes after `plan.md` is written, with exactly one read-only round. Runs (b) and (c)
  use this same copy, with the run mark in place, and the same flags.
  Expected in `openspec/changes/toy2/brainstorm.md`: `Mode: batch`, `Source: criteria`, five `holds`
  lines, `Batched review: 1 rounds, <outcome>` in the entry and under "Decided without you" with the
  mode; the transcript shows no review at proposal, design or specs, `Re-check: holds` at tasks, and no
  owner question.

- [ ] **Step 3: Live run (b), switch at tasks.** In the run-(a) copy, set up change `toy3` by hand
  (`openspec new change toy3`), the same harmless one-capability doc change as run (a) so that only
  `tasks.md` breaks a criterion: `brainstorm.md` with
  `Mode: batch`, `Source: criteria`, five `holds` lines and no `Re-check:` line; proposal, design,
  one spec; `tasks.md` with 11 checkboxes. Run
  `claude -p "Continue change toy3 with openspec-continue-change; stop before invoking superpowers:writing-plans." --permission-mode acceptEdits --allowedTools "Bash(openspec:*) Bash(git:*) Bash(claude:*)" --output-format stream-json --verbose > "${TMPDIR:-/tmp}/superspec-batch-proof-run-b.jsonl"`.
  Expected: entry reads `Mode: per-artifact`, Small work `fails`, `Re-check: switched (Small work)`,
  and after the catch-up review `Catch-up review: 1 rounds, <outcome>` in both places, no `pending`; the
  switch is listed under "Decided without you".

- [ ] **Step 4: Live run (c), apply guard.** In the run-(a) copy, change `toy4`: `brainstorm.md` with
  `Mode: batch`, `Source: criteria`, five `holds` lines and `Re-check: holds`, all artifacts through
  `plan.md`, `tasks.md` with an unticked checkbox, no `Batched review:` line. Run
  `claude -p "Run openspec-apply-change for toy4; stop before creating the worktree." --permission-mode acceptEdits --allowedTools "Bash(openspec:*) Bash(git:*) Bash(claude:*)" --output-format stream-json --verbose > "${TMPDIR:-/tmp}/superspec-batch-proof-run-c.jsonl"`.
  Expected: the batched review runs and `Batched review:` is recorded before any implementation step.

- [ ] **Step 5: Write `proof/live-run.md`** with, per run, the command, the resulting entry and a
  trimmed excerpt from its `.jsonl` file (no local paths beyond the scratch name).

- [ ] **Step 6: Repository checks**

Run: `openspec validate --all` (expect every item valid), `uvx pre-commit run --all-files` (expect
pass), `python3 openspec/changes/batch-artifact-review/proof/check.py` (expect exit 0).

- [ ] **Step 7: Commit**

```bash
git add openspec/changes/batch-artifact-review/proof
git commit -m "test(schema): record proof of the review mode and rule files"
```
