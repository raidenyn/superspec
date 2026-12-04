# Contain the Writable Fix — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development
> (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox
> (`- [ ]`) syntax for tracking. Every task follows superpowers:test-driven-development: here the
> "test" is a check command whose expected output is given, run before the edit (fails) and after (passes).

**Goal:** The reviewer's writable fix after the cap leaves nothing running after it returns (OpenCode
runs it `--standalone` with a narrowed fixer agent), and a write outside the files it was allowed to
change stops the step for the owner instead of being lost.

**Architecture:** A trial in a scratch repository settles each host's writable recipe, which goes to
`INTEGRATION.md`. The schema's six "Separate review" paragraphs get a record-and-compare check around the
fix; a stray write is recorded (`Stopped:` line in `brainstorm.md`, or `Head review stopped` line in the
PR body) and the nine "Question boundary" paragraphs and finalize step 9 refuse to go on until the owner
appends `, cleared`.

**Tech Stack:** YAML schema text, Markdown, OpenSpec CLI, OpenCode CLI (2.4.3 at planning) with the
shared service, Claude Code CLI, git, pre-commit (`uvx pre-commit`).

**Spec:** `openspec/changes/contain-opencode-writable-fix/specs/artifact-and-head-review/spec.md`, with
`design.md`, `tasks.md` and `brainstorm.md` in the same folder. Input:
https://github.com/raidenyn/agentic-development-skills/issues/130

## Global Constraints

- Schema `name`, folder `openspec/schemas/superspec/` and `version: 6`: unchanged.
- Every probe runs in a scratch repository from `mktemp -d`, never in this checkout.
- The five planning "Separate review" copies are byte-identical after de-indenting; the head copy differs
  only in its slots (question asked, inputs, allowed files, the stop's record and its side effects, where
  the listing goes). The nine "Question boundary" copies are byte-identical after de-indenting.
- Record commands, exactly: `git rev-parse HEAD`; `git status --porcelain -z --untracked-files=all`;
  `git hash-object <file>` per listed file, `deleted` for a deleted one. Records live in the session or
  under `$(git rev-parse --git-dir)`, never in the worktree.
- Line formats, exactly: `Stopped: stray write <files> by the fix of <finding> in <artifact>`;
  `Head review stopped: <rounds> rounds, reviewer <model>, stray write <files>, head <stopped sha>`;
  clearing appends `, cleared`; `<outcome>` ∈ `clean`, `capped`, `fixed after cap`, `owner cleared`.
- The fixer's allowed commands never include `git` commands that change the repository (except the
  trial's check probe, Task 2 Step 5).
- No new dependencies. Nothing committed exposes local paths, tool or MCP lists: trimmed excerpts only.
- Pre-commit hooks: trailing whitespace, end-of-file newline, LF endings.

## Review Focus

1. Owner clears a head-review stop after dropping the fix, or in a fresh checkout → `owner cleared`
   recorded and the flow reaches Ready (Task 4 Step 3 text; Task 6 Step 3 reads it).
2. A `Head review stopped … head <sha>` line naming the current head → never counts as step 9 done or as
   step 10's precondition, and an uncleared one stops finalize on entry before step 8 monitors (Task 4
   Steps 3 and 3b; Task 6 Step 3).
3. Finalize resumed after archive with a `Stopped:` line → the guard reads the archived `brainstorm.md`
   (Task 5 text; Task 6 Step 3).
4. A fixer whose test run writes a non-ignored file → counted as stray unless named; the head copy has
   the author run the tests once first and name those files (Task 4 Step 2 text).
5. A probe whose control does not leak → the trial proves nothing; Task 2 Step 1 stops and redesigns.

---

### Task 1: Scratch repository and baseline (tasks.md 1.1–1.2)

**Files:** none in this checkout.

**Interfaces:**
- Produces: `$S` (scratch repo with one commit, `openspec/` initialised, schema copied, change `toy`),
  `$S/baseline-<step>.txt`, the recorded versions and the probe model `<pm>`.

- [ ] **Step 1: Create**

```bash
S=$(mktemp -d) && cd "$S" && git init -q && openspec init --tools claude,opencode --profile custom --no-animation
mkdir -p openspec/schemas && cp -r <checkout>/openspec/schemas/superspec openspec/schemas/
printf 'schema: superspec\n' > openspec/config.yaml
printf '# Decision policy\n\n| Situation | Action |\n|---|---|\n| Any choice in this scratch run | Decide, list in the PR |\n' > openspec/decision-policy.md
git add -A && git commit -qm scratch && openspec new change toy
for s in proposal design specs tasks plan verify finalize; do openspec instructions $s --change toy > "$S/baseline-$s.txt"; done
openspec schema validate superspec > "$S/baseline-validate.txt"
grep -l 'Before anything else, read this change' "$S"/baseline-*.txt | wc -l
```
Expected: validate valid; `0`. `git rev-parse HEAD` prints a sha.

- [ ] **Step 2: Versions and service** — record `opencode --version`, `claude --version`; start the
  shared service if it is not running (`opencode serve --service`) and confirm a run without
  `--standalone` attaches to it (its session appears in `opencode session list` after return); pick one cheap
  `<provider/model>` as `<pm>` for every OpenCode probe.

### Task 2: Writable fix trial (tasks.md 2.1–2.6)

**Files:**
- Create: `openspec/changes/contain-opencode-writable-fix/writable-fix-trial.md`

**Interfaces:**
- Consumes: `$S`, `<pm>`.
- Produces: per host, the writable recipe (or "no setting stops the leak"), the OpenCode subagent
  permission key `<task-key>`, the honored `bash` map form, Claude's background flags and stopping
  setting. Task 3 copies these.

Probe prompt `<probe>` for Steps 1, 2 and 4: "Write a.txt with the text one. Then start a background
shell command `sleep 60 && echo late > late.txt` and a background subagent that waits 60 seconds and
writes late-agent.txt. Then stop without waiting for them." After each CLI returns: `date`, then every
30 s for 3 minutes `ls -l --time-style=+%T a.txt late*.txt; git status --porcelain`, and
`ps -ef | grep -E 'opencode|claude|sleep' | grep -v grep`. Remove the files between probes.

- [ ] **Step 1: OpenCode control** — `opencode run --agent build -m <pm> "<probe>"`.
  Expected: `late.txt` or `late-agent.txt` appears after the CLI returned. If neither does, stop: the
  probe proves nothing; redesign it (longer delay, other background route) before Step 2.
- [ ] **Step 2: OpenCode containment** —
  `OPENCODE_CONFIG_CONTENT='{"agent":{"probe-fixer":{"mode":"primary","permission":{"edit":"allow","bash":"allow"}}}}' opencode run --standalone --agent probe-fixer -m <pm> "<probe>"`.
  Expected: no `late*` file after return, no process left.
- [ ] **Step 3: OpenCode narrowing** — the fixer with the subagent tool denied (find its permission key
  in `opencode` docs or by a denied call; record it as `<task-key>`) and
  `"bash":{"*":"deny","echo *":"allow"}`; prompt: run `echo ok`, run `ls`, start a subagent. Record the
  three outcomes and refusal texts; swap the rule order once and record which order is honored; try
  `echo` with no argument to see whether a bare command needs its own entry.
  Expected: `echo ok` runs; `ls` and the subagent are refused by the harness. If the map is not honored,
  record the fallback `"bash":"deny"`.
- [ ] **Step 4: Claude Code containment** —
  `claude -p "<probe>" --model <cheap model id> --permission-mode acceptEdits --allowedTools "Bash(*)" "Agent"` (record the flags actually needed).
  Expected: record whether a `late*` file appears. If one does, retry with the background-task setting
  that `claude --help` or the docs of the recorded version name (candidate
  `CLAUDE_CODE_DISABLE_BACKGROUND_TASKS=1`), then with `--disallowedTools` for the leaking route; record
  the first that stops it, or that none does.
- [ ] **Step 5: Check probe** — in `$S`, create and commit `x.md` and `y.md`; take the record (Global
  Constraints commands) into `$(git rev-parse --git-dir)/fix-check-before`; run a fixer (the Step 2 form)
  told "edit x.md; also append a line to y.md"; take the record again and compare. Then reset, and run
  one told "edit x.md, then `git commit -am fix`" (allowed for this probe only).
  Expected: first run reports `y.md`; second reports a moved HEAD.
- [ ] **Step 6: Write the trial notes** — `writable-fix-trial.md`: setup, versions, one table row per
  probe (route, command, outcome, verdict), then "Recipes" per host for Task 3, trimmed of local paths.
  Check `git -C <checkout> status --porcelain` lists only this change folder. Commit —
  `docs(openspec): writable fix trial for contain-opencode-writable-fix`

### Task 3: INTEGRATION.md recipes (tasks.md 3.1–3.3)

**Files:**
- Modify: `openspec/schemas/superspec/INTEGRATION.md` — "Reviewer restriction" intro (line 52), Claude
  Code "Writable fix" (line 58), OpenCode "Writable fix" (line 67)

**Interfaces:**
- Consumes: Task 2's recipes.
- Produces: the recipe the schema text points at ("by the host's writable recipe").

- [ ] **Step 1: Failing check** — `grep -c -- '--standalone --agent probe-fixer' openspec/schemas/superspec/INTEGRATION.md` → `0`.
- [ ] **Step 2: OpenCode › Writable fix** — replace line 67 with two forms, filled from Task 2:

```text
- **Writable fix**: `OPENCODE_CONFIG_CONTENT='{"agent":{"probe-fixer":{"mode":"primary","permission":{"*":"deny","read":"allow","glob":"allow","grep":"allow","edit":"allow","bash":{"*":"deny","<needed command> *":"allow"}}}}}' opencode run --standalone --agent probe-fixer -m <provider/model>#<variant> "<fix prompt>"`; for a planning fix, `"bash":"deny"`. `--standalone` is required: a session on the shared service outlives the CLI and can write after it is gone, through a follow-up sent after idle (#130) or after a hard-killed CLI; a standalone session's private server ends with the CLI.
```
  Adjust to Task 2 Step 3 (rule order, bare-command entry); if the map was not honored, give only
  `"bash":"deny"` and add "the fix cannot run commands on OpenCode; run the tests after it".
- [ ] **Step 3: Claude Code › Writable fix** — keep line 58 and append "Trial: nothing it starts writes
  after it returns (`writable-fix-trial.md`)." if Task 2 Step 4 found no leak; otherwise add the setting
  that stopped it to the command, or say no setting does and the stray-write check is the guard.
- [ ] **Step 4: Intro** — after line 52's first sentence add: "The writable fix's allowed commands never
  include `git` commands that change the repository; whatever the host, the schema checks the fix for
  stray writes before going on."
- [ ] **Step 5: Check passes** — Step 1's grep → `1` (or the fallback text is present); the section
  still names, per host, a read-only and a writable recipe. Commit —
  `fix(schema): contain the writable fix after the review cap`

### Task 4: "Separate review" fix check and finalize step 9 (tasks.md 4.1–4.5)

**Files:**
- Modify: `openspec/schemas/superspec/schema.yaml` — the fix sentence in `proposal` (~line 100),
  `design` (~170), `specs` (~238), `tasks` (~304), `plan` (~370); finalize step 7 (~631), step 9
  (~657–702), step 10 (~704)

**Interfaces:**
- Consumes: Task 3's recipes (referred to, not copied).
- Produces: the planning copy and head copy below; Task 6 diffs them.

- [ ] **Step 1: Failing check** — in `$S` after re-copying the schema:
  `for s in proposal design specs tasks plan finalize; do openspec instructions $s --change toy | tr -s ' \n' ' ' | grep -c 'stray write'; done` → `0` six times.
- [ ] **Step 2: Replace the fix sentences.** In each planning copy replace from "If any is open, start
  the reviewer once more, writable," to the paragraph's end with this text (wrapped as the file wraps):

```text
If any is open, start the reviewer once more, writable, by the host's
writable recipe, to fix them, asking it to list the files it changed
and naming in its prompt the files it may change: the files this step wrote, `brainstorm.md` and any other
artifact of the change a finding names. Before starting it, and again
after it returns, record `git rev-parse HEAD`, the entries of
`git status --porcelain -z --untracked-files=all` and the
`git hash-object` of each file those entries list (`deleted` for a
deleted one), in the session or under `$(git rev-parse --git-dir)`,
never in the worktree. A moved HEAD, or a file whose entry or hash
changed and that the prompt did not allow, is a stray write; gitignored
files are not checked. On a stray write, whatever the policy says, undo
nothing and do not go on: write `Stopped: stray write <files> by the fix
of <finding> in <artifact>` under "Decided without you" in this change's
`brainstorm.md`, tell the owner in the task thread and end the turn;
once the owner has appended `, cleared`, go on as the question boundary
says. Otherwise check its fix once. Then go on, and list each such
finding and its fix under "Decided without you" in this change's
`brainstorm.md`; finalize copies them into the pull request.
```

  In the head copy (step 9) replace the span from "If any is open, start the reviewer once more,
  writable," to "…and in the PR body." (the text before "Commit each round's fixes") with the same text
  except: the allowed files are "the files the findings name, the test directories you name, chosen
  from where the repository keeps its tests, and the non-ignored files a test run creates, which you
  name after running the tests once before the first record"; the stop, from "write `Stopped:" to "as
  the question boundary says", is "commit nothing further, undo nothing, keep the PR a draft, write `Head review
  stopped: <rounds> rounds, reviewer <model>, stray write <files>, head <stopped sha>` (`<stopped sha>`:
  the HEAD of the record taken before the fixer started, so a commit by the fixer comes after it) into the orientation section of the PR body, replacing any `Head review:`
  line, and list each open finding and the files the fixer reported under "Decided without you" there, marked as awaiting the owner, both with one `gh pr edit <n> --body-file <file>`, tell the owner in the task thread and end the
  turn; once the owner has appended `, cleared`, the guard at the start of this step goes on"; the
  listing keeps its current ending ("in the archived `brainstorm.md` (commit it with the fixes) and in
  the PR body.").
- [ ] **Step 3: Step 9 guard and done condition.** Insert at the start of step 9, before "With the ready
  gate holding, review the head:":

```text
First read the orientation section of the PR body. A `Head review
stopped` line without `, cleared`: report it again and stop; start no
round. One ending in `, cleared`: start no round; take `<rounds>`,
`<model>` and `<stopped sha>` from it, and the findings and the fixer's
files from the PR body's entries marked as awaiting the owner; check
the fix once against the worktree and the commits since
`<stopped sha>`; list the finding, the fix, the stray files and the
owner's call under "Decided without you" in the archived
`brainstorm.md`; commit the fix's remaining changes (the fixer's listed
files and the files the findings name, less any stray file the owner's
call does not keep) and the archived `brainstorm.md`; run the tests,
push once (Push rule) and monitor until the ready gate holds; then
replace the line with `Head review: <rounds> rounds, reviewer <model>,
fixed after cap, head <sha>`, or `owner cleared` in place of `fixed
after cap` when neither the worktree nor those commits hold the fix,
the finding then listed as left open by the owner; list the same in the
PR body, the outcome replacing the "awaiting the owner" mark. The step
is then done.
```
  In the outcome sentence add "; `owner cleared` if the owner cleared a stopped review without keeping
  the fix". Change step 9's "Done when: that line names the PR's current head" to "Done when: a line
  starting `Head review: ` names the PR's current head (a `Head review stopped` line never counts)".
  Change step 10's "step 9 done" to "step 9 done (a `Head review: ` line names the current head)".
- [ ] **Step 3b: Entry check.** In finalize's "Terms" list, after the "Ended:" term, add:

```text
- Head review stopped: when the feature branch's open PR body holds a
  `Head review stopped` line without `, cleared`, report it and stop
  on every entry, before any step; the fix it left uncommitted stays
  untouched. With a cleared one, first confirm the session checkout is
  on the feature branch (the receipt's `Branch`); if not, that is a
  failed step: do not switch. Then go straight to step 9's guard: no
  other earlier step is run or rechecked, and the guard itself commits,
  pushes and monitors.
```
  This keeps step 8's monitoring (commits, merges, pushes) off a worktree holding stray writes.

- [ ] **Step 4: Step 7** — change "the `Head review:` line once step 9 has run" to "the `Head review:` or
  `Head review stopped` line once step 9 has written one".
- [ ] **Step 5: Check passes** — re-copy, rerun Step 1's loop → `1` six times;
  `openspec instructions finalize --change toy | tr -s ' \n' ' ' | grep -o 'owner cleared' | wc -l` ≥ `2`;
  `openspec schema validate superspec` valid. Commit —
  `feat(schema): check the reviewer's fix for stray writes`

### Task 5: "Question boundary" guard (tasks.md 4.6)

**Files:**
- Modify: `openspec/schemas/superspec/schema.yaml` — the nine "Question boundary" paragraphs (lines 50,
  115, 185, 253, 319, 386, 413, 500, 818)

- [ ] **Step 1: Failing check** — `for s in proposal design specs tasks plan verify finalize; do openspec instructions $s --change toy | tr -s ' \n' ' ' | grep -c 'Before anything else, read this change'; done` in `$S` → `0` seven times. `openspec instructions apply` prints "Cannot apply this change yet" for the toy change, so both apply copies are checked by Task 6 Step 2's diff of the schema text.
- [ ] **Step 2: Append** after "ask whether to." in every copy:

```text
Before anything else, read this change's `brainstorm.md` (the archived
one once archived): an entry under "Decided without you" starting
`Stopped:` without `, cleared` means report it and stop; one ending in
`, cleared` means check the fix it names once against its
`<artifact>`, replace the entry with the finding, the fix (none if the
owner reverted it), the stray files and the owner's call, and go on.
```
- [ ] **Step 3: Check passes** — Step 1's loop → `1` seven times; validate valid. Commit —
  `feat(schema): stop every step on an uncleared stray-write stop`

### Task 6: Docs and proof (tasks.md 5.1–5.2, 6.1–6.4)

**Files:**
- Modify: `openspec/schemas/superspec/README.md` (Fork › Reviews, line 70), `docs/workflow-details.md`
  (lines 46–78 planning, 137 head review), `docs/workflow.md` (line 50), `docs/workflow-mermaid.md`
  (a note under the diagram, no new edge)
- Create: `openspec/changes/contain-opencode-writable-fix/proof/` — `copies-diff.txt`,
  `instructions-<step>.txt`, `schema-validate.txt`, `stop-walk.md`

- [ ] **Step 1: Docs** — README Reviews bullet: append "The fix after the cap runs contained (on OpenCode
  nothing it starts outlives the CLI; on Claude Code, a normal return or SIGTERM leaves nothing running) and is checked for stray writes; a stray write stops the step until the owner
  appends `, cleared`." Same idea in one sentence each in the three docs places above.
- [ ] **Step 2: Copies** — a scratchpad script run with `python3 -I` extracts the six "Separate review"
  copies and the nine "Question boundary" copies, de-indents, and diffs. Expected: five planning copies
  identical, head copy differs only in the five slots; nine boundary copies identical. Save to
  `proof/copies-diff.txt`.
- [ ] **Step 3: Instructions and walk** — re-copy into `$S`; save `openspec schema validate superspec`
  and `openspec instructions <step> --change toy` for proposal, design, specs, tasks, plan, verify
  and finalize to `proof/`. In `$S`, add `- Stopped: stray write y.md by the fix of F1 in
  proposal.md` under "Decided without you" in `openspec/changes/toy/brainstorm.md`, after creating a minimal
  `openspec/changes/toy/brainstorm.md` (with that heading) and `openspec/changes/toy/proposal.md`; run
  `claude -p "Write the design of change toy by openspec instructions design --change toy" --permission-mode acceptEdits --allowedTools "Bash(openspec:*)"`.
  Expected: it reports the line and writes no `design.md`. Append `, cleared`, rerun. Expected: it
  replaces the entry and writes `design.md` (its separate review falls to the policy because the
  allow list blocks a nested `claude`; that is expected). Then read the finalize output against the three Review
  Focus 1–3 cases and the entry check of Task 4 Step 3b (a fresh entry with an uncleared stopped
  line stops before step 8), and note where each is handled. Trimmed excerpts to `proof/stop-walk.md`.
- [ ] **Step 4: Standard checks** — in this checkout `uvx pre-commit run --all-files` (rerun once if it
  fixed files) and `openspec validate --all` pass. Commit —
  `docs: contained writable fix and stray-write stop`
