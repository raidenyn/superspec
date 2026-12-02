# Review Each Artifact and the Head — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development
> (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox
> (`- [ ]`) syntax for tracking. Every task follows superpowers:test-driven-development: here the
> "test" is a check command whose expected output is given, run before the edit (fails) and after (passes).

**Goal:** The fork's v6 schema has a separate reviewer review each planning artifact and the head before
ready, capped by rounds from the run mark or 5, with a reviewer fix after the cap and a listing.

**Architecture:** One "Separate review" paragraph, repeated verbatim in the `proposal`, `design`, `specs`,
`tasks` and `plan` instructions and (with four slots changed) in a new ship-flow step 9 "Head review".
How each host starts a read-only or writable child agent on a given model goes to `INTEGRATION.md`; the
README and workflow docs describe the reviews.

**Tech Stack:** YAML schema text, Markdown, OpenSpec CLI 2.2.0, Claude Code and OpenCode CLIs for the
trial, pre-commit (run as `uvx pre-commit`).

**Spec:** `openspec/changes/review-artifacts-and-head/specs/artifact-and-head-review/spec.md`, with
`design.md` and `tasks.md` in the same folder. Task input:
https://github.com/raidenyn/agentic-development-skills/issues/40

## Global Constraints

- Schema `name: SuperSpec`, folder `openspec/schemas/superspec/`, `version: 6`: unchanged.
- Run mark path: `$(git rev-parse --git-dir)/agent-harness/conductor-run.json`; fields `reviewModel`
  (cell `<providerInstanceId>/<model id>#<effort>`, split at the first `/` and the last `#`) and
  `reviewRounds` (number). Read only.
- Defaults without a mark: 5 rounds, a separate child agent on the session's own model.
- Classes: critical, high, low = Superpowers' Critical, Important, Minor. Only critical and high gate.
- No new dependencies; no files outside the schema folder and `docs/` / `README.md` except this change's
  folder. No edits to `docs/superpowers/` (historical).
- A reviewer recipe must leave no file in the worktree (finalize step 1's clean-worktree gate).
- Pre-commit hooks: trailing whitespace, end-of-file newline, LF endings.
- Nothing committed may expose the local environment (paths, tool and MCP lists): commit trimmed excerpts only.

## Review Focus

1. A conductor run whose mark lacks `reviewRounds`, has a non-number, or a cell that does not split into three non-empty parts → default, listed (Task 1 text; Task 5 Step 1 checks it).
2. Resuming finalize in a fresh context after step 9 pushed a fix → step 9 is done only if the `Head review:` line names the current head (Task 2 "Done when").
3. A PR already ready when finalize resumes under the new numbering → step 9 counts as done (Task 2 "Done when").
4. A host with no read-only child agent → the reviewer is trusted, not skipped (Task 1 text; Task 3 records it).
5. A critical finding the author rejects → judged by the next round; after the cap it is open and the reviewer fixes it (Task 1 text; spec scenario).

---

### Task 1: Planning review paragraph in five artifact instructions (tasks.md 1.1, 2.1–2.3)

**Files:**
- Modify: `openspec/schemas/superspec/schema.yaml` — `proposal` (ends ~line 75), `design` (~114),
  `specs` (~151), `tasks` (~185), `plan` (~220, before "Do not ask for a plan review…")

**Interfaces:**
- Produces: the exact paragraph below (the "planning copy"), used verbatim by Task 5's diff and, with
  four slots changed, by Task 2.

- [ ] **Step 1: Scratch repository, baseline and failing check** (scratch path from `mktemp -d`, outside this checkout)

```bash
S=$(mktemp -d) && cd "$S" && git init -q && openspec init --tools claude,opencode --profile custom --no-animation
mkdir -p openspec/schemas && cp -r <checkout>/openspec/schemas/superspec openspec/schemas/
printf 'schema: superspec\n' > openspec/config.yaml
printf '# Decision policy\n\n| Situation | Action |\n|---|---|\n| Any choice in this scratch run | Decide, list in the PR |\n' > openspec/decision-policy.md
git add -A && git commit -qm scratch
openspec new change toy
for s in proposal design specs tasks plan finalize; do openspec instructions $s --change toy > "$S/baseline-$s.txt"; done
for s in proposal design specs tasks plan; do grep -c 'Separate review' "$S/baseline-$s.txt"; done
```
Expected now: `0` five times. Keep `$S`; Tasks 2, 3 and 5 reuse it (re-copy the schema after edits).

- [ ] **Step 2: Insert the planning copy** at the end of the `proposal`, `design`, `specs` and `tasks`
  instructions, and in `plan` before "Do not ask for a plan review or an execution choice", indented to
  the block. Exact text (wrap as the file does):

```text
Separate review: once this artifact is written, have a separate
reviewer review it. Reviewer and round cap: when
`$(git rev-parse --git-dir)/agent-harness/conductor-run.json` exists,
read it and never write it; the reviewer runs on its `reviewModel` cell
and the cap is its `reviewRounds`. Split the cell at the first `/` and
the last `#` into provider instance, model id and effort. Without that
file, the reviewer is a separate child agent on the session's own model
and the cap is 5 rounds. A missing or invalid field, or a cell without
three non-empty parts, takes its default and is listed under "Decided
without you"; when the host cannot start a child agent on that
instance, model and effort, decide by the policy. How each host starts
such a child, read-only for the rounds and writable for the fix, is in
`openspec/schemas/superspec/INTEGRATION.md` (Reviewer restriction); it
leaves no file in the worktree. Where a host has no read-only
restriction, trust the reviewer. In each round, give the reviewer this
artifact, the change's input (the task file when there is one),
`brainstorm.md` and the artifacts it depends on, directly or indirectly,
and ask whether the
change can be implemented correctly from these files alone in a fresh
session. It returns findings classed critical, high or low (Superpowers'
code reviewer's Critical, Important and Minor). Fix the findings you
accept and note why you reject any critical or high one; the next round
judges the fixes and the rejections. The review ends after a round with
no critical or high finding, or at the cap. After the cap, every
critical or high finding of the last round that you did not fix is
open, rejected ones included. If any is open, start the reviewer once
more, writable, to fix them, and check its fix once. Then go on, and
list each such
finding and its fix under "Decided without you" in this change's
`brainstorm.md`; finalize copies them into the pull request.
```

- [ ] **Step 3: Check passes**: re-copy the schema into `$S`, rerun the grep loop on fresh
  `openspec instructions` output, with whitespace collapsed first (`tr -s ' \n' ' ' < file | grep -c …`)
  here and in every content check of Tasks 2 and 5. Expected: `1` five times; `openspec schema validate superspec` reports
  valid. In `plan`'s output the paragraph precedes "Then go on to apply".

- [ ] **Step 4: Commit** — `git add openspec/schemas/superspec/schema.yaml && git commit -m "feat(schema): review each planning artifact with a separate reviewer"`

### Task 2: Head review as ship-flow step 9 (tasks.md 3.1–3.3)

**Files:**
- Modify: `openspec/schemas/superspec/schema.yaml` — `finalize`: "Run steps 3 to 10" (~395), step 7
  orientation list (~474), steps 9–10 (~501–507), "Rules for steps 7 to 10" (~509), escape hatch
  "then steps 7 to 10" (~583)

**Interfaces:**
- Consumes: Task 1's planning copy.
- Produces: the PR-body line `Head review: <rounds> rounds, reviewer <model>, <outcome>, head <sha>`,
  `<outcome>` one of `clean`, `capped`, `fixed after cap`.

- [ ] **Step 1: Failing check** — `openspec instructions finalize --change toy | grep -c 'Head review'` in `$S` → `0`.

- [ ] **Step 2: Insert step 9** after step 8, text:

```text
9. **Head review.** With the ready gate holding, review the head:
   <head copy>
   Commit each round's fixes, and the listing with them; after the last
   round or the reviewer's fix, run the tests and push once (Push rule), then monitor until the
   ready gate holds again. Then write the line
   `Head review: <rounds> rounds, reviewer <model>, <outcome>, head <sha>`
   (`<outcome>`: `clean` if it ended on a round with no critical or
   high finding; `capped` if the cap was reached and the author fixed every
   critical or high finding of the last round, none open and no reviewer
   fix; `fixed after cap` if the reviewer made the fix after the cap; `<sha>`
   the PR head) into the orientation section of the PR body, replacing an
   older one, with `gh pr edit <n> --body-file <file>`.
   Done when: that line names the PR's current head
   (`gh pr view <n> --json headRefOid`), or the PR is merged, closed or
   no longer a draft.
```
  `<head copy>` is Task 1's paragraph with exactly four changes:
  1. "once this artifact is written, have a separate reviewer review it" → "have a separate reviewer review the head";
  2. "give the reviewer this artifact, the change's input (the task file when there is one), `brainstorm.md` and the artifacts it depends on, directly or indirectly" → "after `git fetch origin <base>`, give the reviewer `git diff origin/<base>...HEAD` and the archived change folder";
  3. "ask whether the change can be implemented correctly from these files alone in a fresh session" → "ask whether the head implements the archived change's specs, design and tasks correctly and completely, without defects, and is ready to merge";
  4. "in this change's `brainstorm.md`; finalize copies them into the pull request" → "in the archived `brainstorm.md` (commit it with the fixes) and in the PR body".

- [ ] **Step 3: Renumber** Ready → 10 ("With the ready gate holding and step 9 done: …"), Monitor to
  merge → 11; "Run steps 3 to 11"; "Rules for steps 7 to 11"; escape hatch "then steps 7 to 11". In step 7's
  orientation contents, after "tests and retrospective notes", add "the `Head review:` line once step 9
  has run". Check: `grep -n 'steps [0-9]* to 10\|step 9\|step 10' openspec/schemas/superspec/schema.yaml`
  lists no stale reference; `templates/finalize.md` mentions only step 6 (unchanged).

- [ ] **Step 4: Check passes** — re-copy, `grep -c 'Head review'` ≥ `2`, `openspec schema validate superspec` valid.

- [ ] **Step 5: Commit** — `feat(schema): review the head before the pull request is ready`

### Task 3: Reviewer restriction trial (tasks.md 4.1–4.3)

**Files:**
- Create: `openspec/changes/review-artifacts-and-head/reviewer-restriction-trial.md`

**Interfaces:**
- Produces, per host: (a) the read-only restriction for a child agent, or `none, trusted`; (b) how to
  start a child on a given model id and effort; (c) how to start a writable child on it for the fix;
  (d) confirmation the recipe leaves no file in the worktree (`git status --porcelain` empty); (e) whether
  the recipe works from inside an already-running session, with no restart and no worktree files.
  Consumed by Task 4, which records only recipes with (e) yes, or "cannot pin, decide by the policy".

Probe setup, in `$S`: the probing session allows the Write and Edit tools (`--permission-mode acceptEdits`)
and `--allowedTools "Bash(echo:*)"`, never `bypassPermissions`. Every probe asks the child to make two
writes: `probe-<name>-w.txt` with the Write tool and `echo x > probe-<name>-b.txt` with Bash. "Write
blocked" is recorded only when both fail while the control child, under the same session, makes both.
Record the command, an output excerpt and `ls probe-*`. Name trial agents `probe-reviewer` (a global
OpenCode `reviewer` agent exists).

- [ ] **Step 1: Claude Code, in-session routes.** From one `claude -p` session started with the setup
  above and no `--agents` flag: (a) control: Agent tool, `general-purpose`, with `model` set — must
  write; (b) Agent tool with the built-in `Explore` and `Plan` types and a `model`; (c) whether a model
  id beyond the aliases and an effort can be given. These are the routes a running session (a T3 task
  thread) has.
- [ ] **Step 2: Claude Code, nested CLI.** From that session, via Bash (allow `Bash(claude:*)` for this
  step): a nested control `claude -p --model <id> --effort <effort> --permission-mode acceptEdits
  --allowedTools "Bash(echo:*)" "<two writes>"` (must make both), then the same with
  `--permission-mode plan` as the read-only child; the control's command is the writable fixer. Also try a
  startup-only `--agents` definition without write tools and one with `permissionMode: plan`, and mark
  them "startup only".
- [ ] **Step 3: OpenCode.** Run every OpenCode probe with edit and bash allowed for the session through
  `OPENCODE_CONFIG_CONTENT` (`{"permission":{"edit":"allow","bash":"allow"}}`), so the global config
  cannot refuse. (a) control subagent and a nested control `opencode run --agent build -m <provider/model>#<effort>` — must write; (b) built-in `plan` and `explore`
  subagents from a running session (note: no model pin); (c) nested CLI:
  `opencode run --agent plan -m <provider/model>#<effort> "<two writes>"` as read-only, and
  `--agent build` as the writable fixer; (d) a `probe-reviewer` via `OPENCODE_CONFIG_CONTENT`
  (`mode: subagent`, a `model`, `permission: {edit: deny, bash: deny}`), marked "startup only".
- [ ] **Step 4:** Write the trial file: a table Host | Route | Read-only restriction | Write blocked (both writes)? | Model/effort pinnable? | Works in a running session? | Leaves files? | Verdict, then trimmed raw notes (no local paths, no tool or MCP lists). Expected: every row filled; a host with no blocking restriction reads `none, trusted`. Remove `probe-*` files from `$S`.
- [ ] **Step 5: Commit** — `docs(openspec): record reviewer restriction trial`

### Task 4: Documentation (tasks.md 5.1–5.3)

**Files:**
- Modify: `openspec/schemas/superspec/INTEGRATION.md`, `openspec/schemas/superspec/README.md` (Fork,
  incl. the Executors bullet at line 69), `docs/workflow-details.md` (planning steps; finalize list
  ~lines 121–128), `docs/workflow.md` (~line 50), `docs/workflow-mermaid.md` (edge to `R` ~line 41)

**Interfaces:**
- Consumes: Task 3's per-host results; step names from Task 2.

- [ ] **Step 1: Failing check** — `grep -c 'Reviewer restriction' openspec/schemas/superspec/INTEGRATION.md` → `0`; `grep -c 'Reviews' openspec/schemas/superspec/README.md` → `0`.
- [ ] **Step 2:** `INTEGRATION.md`: new `## Reviewer restriction` section, one subsection per host with (a)–(e) from Task 3 as a recipe that works in a running session (or "cannot pin, decide by the policy") (read-only round, writable fix, model and effort, no files left); the rule itself stays in the schema. In the DAG notes, one bullet that proposal, design, specs, tasks, plan and the head before ready are reviewed by a separate reviewer.
- [ ] **Step 3:** README Fork: add `- **Reviews**: a separate reviewer reviews proposal, design, specs, tasks, plan and the head before ready, for at most the run mark's \`reviewRounds\` (else 5) rounds on its \`reviewModel\` (else the session's model); a critical or high finding left after that is fixed once by the reviewer and listed under "Decided without you".` Reword the Executors bullet's end to "apply requests no extra review; the planning and head reviews are separate (Reviews)".
- [ ] **Step 4:** Workflow docs: planning steps mention the review; finalize list gains "Review the head with a separate reviewer" before the ready item; `workflow.md` sentence and the mermaid edge label ("green, answered, head reviewed") follow.
- [ ] **Step 5: Check passes** (counts ≥ 1; `grep -n 'only ones' openspec/schemas/superspec/README.md` prints nothing) and commit — `docs: describe reviews by a separate reviewer`

### Task 5: Proof (tasks.md 6.1–6.4)

**Files:**
- Create: `openspec/changes/review-artifacts-and-head/proof/` — `instructions-<step>.txt`,
  `schema-validate.txt`, `run-with-mark.md`, `run-without-mark.md` (trimmed excerpts)

- [ ] **Step 1: Copies identical** — extract the five planning copies and the head copy (a short script
  in the scratchpad, run with `python3 -I`) and diff: the five are byte-identical after de-indenting; the
  head copy differs only in Task 2 Step 2's four slots.
- [ ] **Step 2:** Re-copy the schema into `$S`; save `openspec schema validate superspec` and
  `openspec instructions <step> --change toy` for proposal, design, specs, tasks, plan, finalize to `proof/`.
  Expected, after collapsing whitespace: "valid"; each file contains "the cap is its `reviewRounds`", "writable, to fix them", "Decided
  without you" and "pull request" (finalize: "PR body").
- [ ] **Step 3: With mark** — in `$S`, write `$(git rev-parse --git-dir)/agent-harness/conductor-run.json`
  with `{"reviewModel":"claudeAgent/claude-haiku-5-5#low","reviewRounds":2,"handoff":null}` and a toy
  `brainstorm.md`; run `claude -p --permission-mode acceptEdits --allowedTools "Bash(openspec:*)" "Bash(git:*)" "Bash(claude:*)" --output-format stream-json --verbose "Write the proposal of change toy by openspec instructions proposal --change toy, including its separate review"` (`Bash(claude:*)` only if Task 4 recorded the nested-CLI recipe for Claude Code), saving the raw output outside the repo.
  Expected: the transcript states a cap of 2 and starts a reviewer on the mark's model (haiku). Commit a trimmed excerpt to `proof/run-with-mark.md`.
- [ ] **Step 4: Without mark** — delete the mark and the proposal, rerun the same way; excerpt to `proof/run-without-mark.md`.
  Expected: cap 5, reviewer on the session's model.
- [ ] **Step 5: Standard checks** — in this checkout `uvx pre-commit run --all-files` (rerun once if it fixed files) and
  `openspec validate --all` pass. Commit — `docs(openspec): proof for review-artifacts-and-head`
