# Unavailable Reviewer — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development
> (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox
> (`- [ ]`) syntax for tracking. Every task follows superpowers:test-driven-development. Here the
> "test" is a check command with its expected output given: run it before the edit (it fails) and after
> (it passes).

**Goal:** Every "Separate review" paragraph of the fork's v6 schema defines a failed round. It retries
the round once, then falls back to the session's own model for the rest of that review, or stops and
asks. The fallback shows in the PR.

**Architecture:** One block of new sentences goes into each of the six copies of the "Separate review"
paragraph in `openspec/schemas/superspec/schema.yaml`, word for word identical in every copy. It replaces
the "decide by the policy" clause for an unstartable child. Finalize step 9's `Head review:` line gains
the fallback form. `INTEGRATION.md` records how a failed round shows per host, by trial. The README and
`docs/workflow-details.md` mention the rule.

**Tech Stack:** YAML schema text, Markdown, OpenSpec CLI, Claude Code and OpenCode CLIs for the trial,
pre-commit (`uvx pre-commit`).

**Spec:** `openspec/changes/review-model-unavailable/specs/artifact-and-head-review/spec.md`, with
`design.md`, `tasks.md` and `brainstorm.md` in the same folder. Input:
https://github.com/raidenyn/agentic-development-skills/issues/133

## Global Constraints

- Schema `name: SuperSpec`, folder `openspec/schemas/superspec/` and `version: 6` stay unchanged.
- Verdict line, exactly: `Verdict: <n> critical, <n> high, <n> low`, asked for as plain text. A round
  has a verdict when its last non-empty line of stdout and stderr together, with colour codes, `*`, `_` and
  backticks removed from the line, matches `^[[:space:]]*([-*>][[:space:]]*)?Verdict: [0-9]+ critical, [0-9]+ high, [0-9]+ low\.?[[:space:]]*$`
  (`grep -E`).
- Listing, exactly: `Reviewer for <step>: <cell> failed (<reason>); used <session model>`.
  - `<step>` is the artifact id, or `head`.
  - `<reason>` is `exit <code>: <line>`, `timeout`, `no verdict` or `cannot start`; `<line>`, colour
    codes removed, is the first output line starting with `Error`, else the first non-empty stdout
    line, else the first non-empty line.
- Head line: `Head review: <rounds> rounds, reviewer <model>, <outcome>, head <sha>`.
  - `<model>` is written `<session model> (fallback from <cell>)` after a fallback.
  - `<rounds>` counts completed rounds only.
- The new block is identical in all six copies. The copies still differ only in the four existing slots:
  - what is reviewed;
  - its inputs;
  - the question;
  - where the listing goes.
- Not in scope: `openspec/decision-policy.md` (this repository has none) and the conductor.

## Review Focus

1. A reviewer exits 0 but prints only a provider error. It must count as failed, because there is no
   verdict. Pinned by the schema text (Task 2 check); a host that appends stderr after a good answer
   is caught by Task 1 Step 2.
2. A wrapper hides the exit status or extracts findings. `INTEGRATION.md` must say to check the
   reviewer command's own status and the full output (Task 3 check).
3. The head copy keeps the old "decide by the policy" clause. Task 2's check counts zero occurrences
   in the schema.
4. The copies drift apart. Task 4's copies diff.
5. The README or the docs still describe "decide by the policy" for an unavailable reviewer. Task 3
   greps for it.

---

### Task 1: Trial how a failed reviewer shows

**Files:**
- Create: `openspec/changes/review-model-unavailable/reviewer-failure-trial.md`

**Interfaces:**
- Produces: per host, the exit status, the stream (stdout or stderr) and the first non-empty line for
  an invalid model and a valid one, or "cannot confirm". Task 3 copies these facts into
  `INTEGRATION.md`.

- [ ] **Step 0:** Record stdout and stderr separately in every run below.
- [ ] **Step 1: Claude Code, invalid model.** Run
  `claude -p "Say hi, then end with the line: Verdict: 0 critical, 0 high, 0 low" --model claude-no-such-model --effort low --permission-mode plan >out.txt 2>err.txt; echo $?`
  in a scratch directory outside the repository. Record the exit code and the first non-empty line of
  each stream.
- [ ] **Step 1b: One real round.** Run the read-only recipe with the session's model on this
  change's `proposal.md` using the Task 2 block's round wording (review prompt ending "End your final
  message with the line: Verdict: <n> critical, <n> high, <n> low"). Record its last non-empty line and whether it matches the Global Constraints regex exactly.
  If it is not the verdict (for example plan-mode wording), strengthen the block's request before
  Task 2 and record why.
- [ ] **Step 2: Claude Code, valid model.** Run the same with `--model claude-haiku-5-5`, once with
  separate streams and once with `2>&1`. Record whether the last non-empty line of the combined output
  matches the verdict regex. Do the same for OpenCode's valid model in Step 3. If any host's combined
  last line is not the verdict, change the rule everywhere it is stated (proposal, design Decision 2, spec, tasks.md 2.1, this plan's Global Constraints and Task 2 block, Task 3's INTEGRATION and README text) to "the last
  non-empty stdout line; stderr only for `<reason>`" before Task 2.
- [ ] **Step 3: OpenCode.** Run
  `OPENCODE_CONFIG_CONTENT='{"agent":{"probe-reviewer":{"mode":"primary","permission":{"edit":"deny","bash":"deny"}}}}' opencode run --standalone --agent probe-reviewer -m <provider>/no-such-model#low "<same prompt>"`,
  then the same with a model the machine can run. If `opencode` is missing or no provider works,
  record "cannot confirm" for the case that could not run.
- [ ] **Step 4: Reconcile.** If a result differs from design Decision 8 or the spec scenario
  "Failed round documented", change those to match the trial (tasks.md 1.3).
- [ ] **Step 5: Write the trial notes.** Put the commands, outcomes and the host versions
  (`claude --version`, `opencode --version`) in `reviewer-failure-trial.md`. Trim local paths.
- [ ] **Step 6: Commit**
  `git add openspec/changes/review-model-unavailable/reviewer-failure-trial.md && git commit -m "docs(openspec): trial a failing reviewer on each host"`

### Task 2: The rule in the six review paragraphs

**Files:**
- Modify: `openspec/schemas/superspec/schema.yaml`. The paragraphs sit at about lines 77–105
  (proposal), 147–175 (design), 215–243 (specs), 280–308 (tasks), 344–372 (plan) and 657–700
  (finalize step 9). Locate them by the text, not by these numbers.

**Interfaces:**
- Produces: the exact block below. Tasks 3 and 4 quote it.

- [ ] **Step 1: Write the failing check**

```bash
f=openspec/schemas/superspec/schema.yaml
c(){ tr -s ' \n' '  ' < $f | grep -o "$1" | wc -l; }
test "$(c 'decide by the policy')" = 0 \
 && test "$(c 'A round has failed when')" = 6 \
 && test "$(c 'Verdict: <n> critical, <n> high, <n> low')" = 6 \
 && test "$(c 'fallback from <cell>')" = 1 && echo PASS
```
  (Counts on whitespace-collapsed text, so line wrapping does not matter.)
  Expected now: no output (it fails).

- [ ] **Step 2: Remove the policy clause in all six copies.** Change
  `…takes its default and is listed under "Decided without you"; when the host cannot start a child
  agent on that instance, model and effort, decide by the policy.` to
  `…takes its default and is listed under "Decided without you".` Keep each copy's line wrapping
  style: wrap at about 72 columns with the copy's indentation.

- [ ] **Step 3: Insert the block in all six copies.** Replace the sentence
  `It returns findings classed critical, high or low (Superpowers' code reviewer's Critical, Important
  and Minor).` with this exact text, re-wrapped to the copy's indentation:

```text
It returns findings classed critical, high or low (Superpowers'
code reviewer's Critical, Important and Minor), and is asked to end
its final message with the plain-text line
`Verdict: <n> critical, <n> high, <n> low`, numbers filled in. A
round has failed when the reviewer's command exits non-zero (a
reviewer started without a command has no exit status), when the
last non-empty line of its output, stdout and stderr together and
ignoring Markdown emphasis, backticks and colour codes, is not
such a verdict, or
when the host cannot start a child on the cell's instance, model and
effort (or the session's model when there is no cell). Run the
reviewer command with the host's longest timeout set explicitly (in
the background where the host allows; see INTEGRATION.md); a
command killed by your own tool's timeout is rerun once that way,
that rerun is the round's retry, and if it is killed too the round
has failed. A failed round
gives no findings, even if its output holds some, and does not count
as a round. Retry a failed round once on the same reviewer. When the
run mark's reviewer, unless it is already on the session's own
model, fails a round and that round's retry, run the rest of this
review, rounds already completed still counting, on a separate child
on the session's own model id, at the session's effort where the
host exposes it (else without an effort flag), started by the session host's own recipe whatever
the cell's instance, and list
`Reviewer for <step>: <cell> failed (<reason>); used <session model>`
under "Decided without you" with this review's other listings
(`<step>`: the artifact id, or `head`; `<reason>`, for the retry:
`exit <code>: <line>`, `timeout`, `no verdict` or `cannot start`,
`<line>` being, colour codes removed, the first output line starting
with `Error`, else the first non-empty stdout line, else the first
non-empty line). The next review starts from the cell again. When a
reviewer already on the session's own model (no run mark, a cell
that took its default or names the session's model id, or the
fallback) fails a round and that round's retry, stop and ask in the
task thread (or, outside a conductor run, the session). The writable fix below runs on the
reviewer of the last completed round, has failed when its command
exits non-zero or cannot start, and gets the same retry, fallback,
listing and stop.
```

  The rest of the paragraph, from "Fix the findings you accept" on, stays as it is.

- [ ] **Step 4: Change the head line in finalize step 9.** After
  `` `Head review: <rounds> rounds, reviewer <model>, <outcome>, head <sha>` ``, before
  `` (`<outcome>`: ``, add:
  `` (`<rounds>`: completed rounds only; `<model>`: the reviewer of the last completed round, written `<session model> (fallback from <cell>)` when that round ran on the fallback; a fallback used only by the fix does not change it) ``.
  Keep the existing `<outcome>` and `<sha>` parenthesis as it is.

- [ ] **Step 5: Run the check from Step 1.** Expected: `PASS`. Then run
  `openspec schema validate superspec`. Expected: valid.

- [ ] **Step 6: Commit**
  `git commit -am "feat(schema): retry or replace a reviewer whose model cannot run"`

### Task 3: Documentation

**Files:**
- Modify: `openspec/schemas/superspec/INTEGRATION.md` (section "Reviewer restriction" and its closing
  sentence)
- Modify: `openspec/schemas/superspec/README.md` ("Fork" › "Reviews" bullet)
- Modify: `docs/workflow-details.md`: the planning-step sentence "A separate reviewer reviews it once
  it is written, for a capped number of rounds." (5 places), and finalize list item 7

**Interfaces:**
- Consumes: Task 1's trial notes and Task 2's block wording.

- [ ] **Step 1: Write the failing check**

```bash
grep -q '^### Failed round' openspec/schemas/superspec/INTEGRATION.md \
 && ! grep -q 'decide by the policy' openspec/schemas/superspec/INTEGRATION.md openspec/schemas/superspec/README.md docs/workflow-details.md \
 && grep -q 'Verdict:' openspec/schemas/superspec/README.md \
 && test "$(grep -c 'retried once and then falls back' docs/workflow-details.md)" = 6 && echo PASS
```
  Expected now: no output.

- [ ] **Step 2: Add the INTEGRATION.md section.** Keep the narrowed closing sentence (below) where
  it is now, then insert `### Failed round` after it, before `## Borrowed logic`. It covers:
  - per host, the exit status and stream from Task 1 (or "cannot confirm");
  - check the exit status of the reviewer command itself: run any pipe with `set -o pipefail` or read
    `${PIPESTATUS[0]}`, and never judge by a filter's (`tee`, `grep`) exit status;
  - read the verdict from the full output, stderr included, never from extracted findings;
  - keep both the combined output (verdict) and stdout on its own (`<line>`); a single `2>&1` capture
    loses the second. In bash, with the capture files outside the worktree:

    ```bash
    d=$(mktemp -d)
    : >"$d/all"
    <reviewer command> </dev/null 2>>"$d/all" | tee "$d/out" >>"$d/all"
    code=${PIPESTATUS[0]}
    printf 'dir=%s code=%s\n' "$d" "$code"
    exit "$code"
    ```

    The last two lines print `dir=<path> code=<status>` and end the call with the reviewer's exit
    status; shell variables do not outlive the call, so read `all` and `out` from the printed
    directory. `all` is the combined output and `out` is stdout. The
    order of lines across the two streams in `$d/all` is approximate;
  - a fix run is judged by its exit status alone;
  - the rule itself is in the schema's review paragraph.

  Also in the note: run each reviewer command in the background or with the host's longest timeout
  (Claude Code: Bash with `run_in_background: true` and `timeout: 7200000`, since the background
  default is shorter, 30 minutes in 2.1.332; OpenCode: by trial or "cannot confirm")
  and wait for it to exit; a command killed by the calling tool's timeout is not a model failure.
  The fallback child is started by the session host's own recipe, whatever the cell's instance.

  Replace the closing sentence "Where a host cannot pin the requested model or effort, decide by the
  policy." with: "A child that cannot be started on the requested model is a failed round (schema
  review paragraph). Where a host starts it but cannot confirm the requested effort, pass it as
  the host's effort setting (`#<effort>` on OpenCode) and go on without asking." and
  change the OpenCode "Model and effort" note's "so decide by the policy" the same way.

- [ ] **Step 3: Extend the README "Reviews" bullet.** After its last sentence add the sentence: "A
  round whose reviewer exits non-zero or ends without a `Verdict:` line does not count; after one
  retry the rest of that review falls back to the session's model and is listed, and if the
  session's model fails too the run stops and asks."

- [ ] **Step 4: Update `docs/workflow-details.md`.**
  - Planning steps: after each "A separate reviewer reviews it once it is written, for a capped
    number of rounds." add "If the reviewer's model cannot run, it is retried once and then falls
    back to the session's own model, listed in the pull request."
  - Finalize item 7 becomes: "When the pull request is green, free of conflicts and answered: review
    the head with a separate reviewer, for a capped number of rounds (if the reviewer's model cannot
    run, it is retried once and then falls back to the session's own model, listed in the pull
    request), and record the result in the pull request body." Keep it on one line.

- [ ] **Step 5: Run the check from Step 1.** Expected: `PASS`.

- [ ] **Step 6: Commit**
  `git commit -am "docs: describe the failed review round and the reviewer fallback"`

### Task 4: Proof and follow-ups

**Files:**
- Create: `openspec/changes/review-model-unavailable/proof/copies-diff.txt`,
  `proof/schema-validate.txt`, and `proof/instructions-<step>.txt` for proposal, design, specs,
  tasks, plan and finalize
- Modify: `openspec/changes/review-model-unavailable/brainstorm.md` ("Open Questions")

- [ ] **Step 1: Check the copies.** Extract the six "Separate review" paragraphs: each runs from
  "Separate review:" to "finalize copies them into the pull request." (planning) or to "and in the PR
  body." (head). Collapse whitespace and compare.
  - Expected: the five planning copies are identical.
  - Expected: the head copy differs only in the four slots, the same word diff as the archived
    `2026-12-02-review-artifacts-and-head/proof/copies-diff.txt`.
  - Expected: the new block appears verbatim in all six.

  Save the output to `proof/copies-diff.txt`.
- [ ] **Step 2: Validate the schema and the instructions.** In a scratch repository
  (`git init`, `openspec init --tools claude --profile custom --no-animation`, copy
  `openspec/schemas/superspec/` in, `schema: superspec`, `openspec new change toy`):
  - run `openspec schema validate superspec`; expected: valid;
  - run `openspec instructions <step> --change toy` for the six steps; expected, after collapsing
    whitespace: each contains `Verdict: <n> critical`, `A round has failed when` and `fallback`, and
    finalize also `(fallback from <cell>)`.

  Save the outputs under `proof/`.
- [ ] **Step 3: Run the repository checks.** In this repository run `uvx pre-commit run --all-files`
  and `openspec validate --all`. Expected: both pass.
- [ ] **Step 4: File the follow-ups.** File two issues in `raidenyn/agentic-development-skills`
  with `gh issue create`:
  - "Decision policy: point the unavailable-reviewer case to the schema rule";
  - "Conductor: refresh the reviewModel of a run still in planning when the board changes" (#133 fix
    idea 3).

  Each links #133. Add both links under "Open Questions" in `brainstorm.md`. If filing fails, list
  the two titles there as still to be filed and mention them in the PR.
  The PR refers to #133 ("Part of" / "Refs") and does not close it; #133 closes once the follow-ups
  are linked from it.
- [ ] **Step 5: Commit**
  `git add openspec/changes/review-model-unavailable && git commit -m "docs(openspec): proof for review-model-unavailable"`
