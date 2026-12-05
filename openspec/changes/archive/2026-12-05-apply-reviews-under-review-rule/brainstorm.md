## Design Summary

Input: issue raidenyn/superspec#9, "Put task and whole-branch reviews under the Review rule, and say which
reviewer model wins". The issue's Expected section is the agreed design; this change was fast-forwarded
from it without further owner questions.

**Why.** The Review rule of `rules/review.md` covers only the planning reviews and the head review. The
apply step hands the task reviews and the whole-branch review to `superpowers:subagent-driven-development`
(or `superpowers:executing-plans`), whose own "Model Selection" picks the reviewer's model. In
raidenyn/agentic-development-skills#108 the agent read the run mark's `claudeAgent/claude-opus-5-5#medium`
cell as not applying on OpenCode and ran every apply review on OpenCode's `reviewer` agent with
`openai/gpt-6.2-sol`, as the machine's OpenCode `AGENTS.md` routes it. Five hand-started sessions reviewed
on Claude Opus because the owner asked for it in the thread, a case the rule has no place for. The
OpenCode mapping from a cell's instance name to a provider was never exercised, and a fix made after the
whole-branch review's re-review went to verify unreviewed.

**Goals**
- Every review in a Superspec run (planning, task, whole-branch, head) picks its reviewer model the same
  way, in a stated order: the owner's instruction in the thread, then the run mark's cell, then the
  session's own model. Host routing files never override it.
- Task reviews and the whole-branch review use the Review rule's reviewer choice and its failed-round
  handling (verdict line, one retry, fallback to the session's model, listing, stop).
- A fix after the whole-branch review is re-reviewed before verify.
- The OpenCode mapping from a cell's instance to a provider is trialled and written down; a cell the host
  cannot start is a failed round, never "not applying".

**Non-goals**
- Superpowers' task fix loop, its round cap and its breaker stay as they are; only who reviews and what
  counts as a failed review round change.
- Implementers keep Superpowers' Model Selection.
- No change to the planning review flow, the review mode, the head review's recording, or the DAG.
- No repository review launcher (open point of the issue, raidenyn/agentic-development-skills#145).

**Anti-goals**
- A host's routing file (`AGENTS.md`, `CLAUDE.md`, an agent definition such as OpenCode's `reviewer`)
  silently choosing a different reviewer model than the rule names.
- A cell being skipped because its instance belongs to another host.

### Reviewer choice (Review rule)

The reviewer for every review is chosen in this order:

1. **Owner's instruction**: a reviewer model the owner named for reviews in the thread (the task thread,
   or the session outside a conductor run), as a cell or a model id with optional effort. It holds until
   the owner changes it, for every review after it, unless the owner limits it.
2. **Run mark's cell**: `reviewModel` of `conductor-run.json`, as today.
3. **Session's own model**: as today.

Host routing files, machine instructions and agent definitions do not count as the owner's instruction
and never override the order. The round cap stays the run mark's `reviewRounds`, else 5. An owner-named
reviewer is listed under "Decided without you" once per change (`Reviewer: <used> for <scope> (owner instruction: "<words>")`)
and, like a cell, falls back to the session's own model after a failed round and its retry, listed as
today with the owner's model in place of `<cell>`.

A cell applies on every host. When its instance belongs to another host (`claudeAgent/...` on OpenCode),
map it by the host's recipe in `INTEGRATION.md`; when no mapping starts a child on that model, the round
has failed with reason `cannot start`, and the retry and fallback follow.

### Apply reviews

A new section "Apply reviews" in `rules/review.md`, named by the `apply:` block for both executors (2a
and 2b):

- Every review the executor runs (each task review, each scoped re-review, the whole-branch review and its
  re-reviews) is a round under the Review rule's reviewer choice: started by the host's read-only recipe
  in `INTEGRATION.md`, asked for the `Verdict:` line, failed rounds retried once and then replaced by the
  session's model, the fallback listed as `Reviewer for <step>: ...` with `<step>` `task <N>` or
  `whole-branch review`, and the stop when the session's own model fails. The executor's Model Selection
  does not apply to reviewers.
- The fix loop for task reviews stays the executor's.
- **Whole-branch re-review**: any change to the branch after the whole-branch review (the executor's fix
  wave, or a fix the controller makes to a residual finding) gets a scoped re-review on the same reviewer
  choice before the receipt. The loop ends on a re-review with no critical or high finding, or at the
  Review rule's cap, the whole-branch review counting as the first round. Findings still open at the cap
  are listed under "Decided without you" and reach verify and the pull request.

### OpenCode mapping trial

In apply, trial on this machine (OpenCode v2.4.3): a cell whose instance is an OpenCode provider id, a
cell whose instance is not (e.g. `claudeAgent/<model>#<effort>`), and the lookup of the model id in
`opencode models`. Write the result into `INTEGRATION.md` › OpenCode › Run mark cell, replacing "cannot
confirm" where the trial settles it.

## Alternatives Considered

### Alternative A: Override only in the apply instruction
- **Approach**: Add the reviewer choice to the `apply:` block's 2a and 2b text and leave the Review rule
  untouched.
- **Pros**: Smallest edit; one place.
- **Cons**: Two statements of the reviewer choice (Review rule and apply) that can drift; the owner's
  instruction and the host-routing statement would still be missing from planning and head reviews.
- **Why not chosen**: The issue asks for one order for every review; the shared rule file exists for this.

### Alternative B: Run the Review rule in full for apply reviews
- **Approach**: Replace Superpowers' task reviews and whole-branch review with the Review rule's rounds,
  cap and writable fix.
- **Pros**: One review flow everywhere.
- **Cons**: Fights `subagent-driven-development`'s fix loop, ledger and implementer fixes; the writable
  reviewer fix and its stray-write check would replace the implementer's TDD fixes.
- **Why not chosen**: The issue asks for the reviewer choice and the failed-round fallback, not the
  whole rule; the executor's loop works.

### Alternative C: Reviewer choice in the Review rule, apply reviews in their own section (chosen)
- **Approach**: State the order once in the Review rule; add an "Apply reviews" section that brings the
  executor's reviews under that choice and the failed-round handling, plus the whole-branch re-review.
- **Pros**: One statement of the order; the executor keeps its loop; the gap after the whole-branch
  review is closed.
- **Cons**: A third capability; `shared-schema-rules` lists one more section.
- **Why not chosen**: Chosen.

## Agreed Approach

Alternative C. It follows the issue's Expected section point by point and keeps the rule stated once in
`rules/review.md`, as the `shared-schema-rules` capability requires.

## Key Decisions

- Order of reviewer choice: owner's instruction in the thread, run mark's cell, session's own model. Host
  routing files never override it. The cap is unaffected by the owner's model instruction.
- An owner-named reviewer gets the same retry, fallback and listing as a cell.
- A cell applies on every host; an unmappable instance is a failed round (`cannot start`), not a reason
  to skip the cell.
- Apply reviews (task, scoped re-review, whole-branch, whole-branch re-review) use the reviewer choice,
  the host's read-only recipe, the verdict line and the failed-round handling; the executor keeps its fix
  loop. Implementers keep the executor's Model Selection.
- A change to the branch after the whole-branch review is re-reviewed before the receipt, up to the
  Review rule's cap; findings open at the cap are listed, not silently dropped.
- The OpenCode mapping is trialled in apply and recorded in `INTEGRATION.md`.
- Capabilities: `artifact-and-head-review` (reviewer choice requirement modified), `shared-schema-rules`
  (the new section in `rules/review.md`), new `apply-reviews`.

## Review mode

Mode: per-artifact
Source: criteria
- Scope (2 or fewer capabilities): fails — three capabilities: `artifact-and-head-review`, `shared-schema-rules` and the new `apply-reviews`
- No breaking spec change: holds — requirements are modified or added, none removed or renamed; the reviewer order makes explicit what the session model default already implied
- No migration: holds — schema text only; a repository takes it by copying the schema folder
- Small work (8 or fewer checkboxes): fails — about 10 expected (trial, rule text, apply text, three docs, proofs, validation)
- No sensitive area: holds — no security, permissions, money or data loss; no decision policy in this repository

## Decided without you

- Review mode: `per-artifact` (criteria: Scope and Small work fail).
- Change name `apply-reviews-under-review-rule`.
- The issue was taken as the design approval (fast-forward run); no owner questions were asked.
- Open point of the issue (naming a repository's review launcher, raidenyn/agentic-development-skills#145):
  left out of this change; the rule names no launcher.
- The owner's reviewer instruction holds for every later review of the change until the owner changes it,
  and is listed once as `Reviewer: <used> for <scope> (owner instruction: "<words>")`.
- Findings still open after the whole-branch re-review cap are listed and the run goes on to verify,
  rather than stopping: the head review reviews the branch again before ready.
- Implementers keep Superpowers' Model Selection; only reviewers move under the rule.
- Proposal review round 1 (4 high, 4 low, all fixed):
  - Apply reviewers start by the host's command-line recipe, not the in-session subagent tool, with the
    executor's own prompt plus the `Verdict:` request; a spec-compliance ❌ counts as at least high.
  - 2b (`executing-plans`) never self-reviews: its whole-branch review and re-reviews use the same
    command-line child; a host that cannot start one is a failed round (`cannot start`).
  - The whole-branch re-review loop overrides `final-review.md`'s single fix wave; each fix between rounds
    is made by one fix subagent (2a) or the session (2b) with the complete findings list, under
    test-driven development.
  - The `Reviewer: <used> for <scope> (owner instruction: "<words>")` line under "Decided without you" is the record later
    steps and resumed sessions take the owner's reviewer from (newest line wins).
- Design review round 1 (3 high, 6 low, all fixed):
  - A cell's instance names the host whose CLI starts the reviewer (`claudeAgent` is Claude Code,
    `opencode` is OpenCode), from any session host; only an instance with no known host is mapped by the
    session host. This makes the issue's case run on the cell's model instead of the fallback.
  - The Review rule's writable fix after the cap, stray-write check and outcome values are not used in
    apply; code fixed for a verify FAIL is left to verify and the head review.
  - In a re-review, a NOT ADDRESSED finding keeps its class.
- Proposal review round 2 (3 high, 5 low, all fixed):
  - The whole-branch loop replaces both executors' single fix wave; under 2a the executor's own scoped
    re-review is round 2; each re-review covers the range from the head the last round saw to `HEAD`;
    2b's re-reviews use `subagent-driven-development`'s `re-review-prompt.md`.
  - Reviewer children get the template's prompt body only, without its model line; "⚠️ Cannot verify"
    items are graded by the controller, a confirmed gap counting as high; new breakage counts by its own
    severity.
  - The stop when the session's own model fails is added to the executor's stop conditions.
- Proposal review round 3 (2 high, 4 low, all fixed): the new stop is added to both executors' stop
  lists; before the cap the controller does not re-grade, park or decline a critical or high finding of
  the whole-branch loop; the README requirement moves to "The fork lists the reviews as a difference
  from upstream".
- Design review round 2 (3 high, 5 low, all fixed): on OpenCode an instance that is a listed provider is
  that provider; on Claude Code an instance other than `opencode` is dropped; an owner's family or alias
  ("Opus") is passed as the host's alias or resolved to the newest id and recorded with the owner's
  words, a Claude model going to Claude Code; an instruction naming no model is listed as not used; the
  host-mapping trial is run by the apply session itself before the executor starts.
- Proposal review round 4 (1 high, 4 low; the high, one record format, was already fixed): low findings
  follow the executor's own handling, a later fix of one is re-reviewed; after the cap the controller
  changes no code; 2b on a host with no reviewer child now stops, named as a behaviour change.
- Design review round 3 (2 high, 5 low, all fixed): instance `opencode` with a model id without `/`
  means OpenCode's own `opencode` provider; whole-branch re-reviews use `re-review-prompt.md` with
  `plan.md` as brief, a fix summary in the plan's SDD workspace as report and the previous round's critical and
  high findings; a change that fixes no finding gets `code-reviewer.md`; the trial says how to run on
  each host, with a `probe-cross` agent for `claude -p` from OpenCode.
- Proposal reviewed per artifact: 5 rounds, clean (round 5: 0 critical, 0 high, 6 low, all fixed: a fix
  of a low finding that would need a round beyond the cap is not made; an owner's reviewer instruction
  first given at finalize is recorded with the head review's listings).
- Specs review round 1 (1 high, 6 low, all fixed): task reviews keep the executor's fix loop, cap and
  breaker, only the whole-branch loop counts against the Review rule's cap; `<cell>` for an owner's
  instruction is the reviewer as used (id or host alias); the receipt waits for every commit after the
  whole-branch review to be reviewed, except after the cap.
- Design review round 4 (1 high, 3 low, all fixed): the fix summary goes into the plan's SDD workspace
  (in the worktree, git-ignored), not under the git dir; under 2a round 1's fixer gets every finding; a
  non-Claude bare model id goes to OpenCode's provider lookup when `opencode` is installed.
- Specs reviewed per artifact: 2 rounds, clean (round 2: 0 critical, 0 high, 7 low, all fixed: "Rounds end
  on no open critical or high finding" and "The reviewer fixes once after the cap" now name planning and
  head reviews only; a failed apply round counts toward no cap; a fix of low findings after the last
  round is a re-review round with those findings).
- Design reviewed per artifact: 5 rounds, clean (round 5: 0 critical, 0 high, 6 low, all fixed: an owner's
  instruction is a cell only with all three parts; the trial task stays out of `plan.md`'s executor task
  list and is ticked by the controller).
- Tasks review round 1 (2 high, 5 low, all fixed): apply reviews read the run mark from the session
  checkout's git dir, since a worktree made in apply step 1 has its own git dir without it; tasks 2.1
  and 2.2 cover every requirement of their specs.
- Tasks reviewed per artifact: 2 rounds, clean (round 2: 0 critical, 0 high, 3 low, all fixed: the
  trial file is committed before the executor starts; the proof searches cover the retry sentence,
  `fix failed (<reason>)` and "did not exercise").
- Plan review round 1 (1 high, 5 low, all fixed): the 2b stub carries the exact missing-file sentence;
  the trial runs after apply step 1 and before step 2; commits name their files.
- Plan reviewed per artifact: 2 rounds, clean (round 2: 0 critical, 0 high, 7 low, all fixed: the
  executor's workspace deletion waits until the whole-branch loop ends; this change's own apply follows
  the schema as checked out at apply start).

- Reviewer: claude-fable-5-2 for this review (owner instruction: "Review with Fable"): one review of all
  planning artifacts together, after the per-artifact reviews.
- Fable review round 1 (1 high, 10 low, all fixed): the owner's `Reviewer:` record carries a scope
  (`all reviews` … `this review`) and a withdrawal line `Reviewer: default for <scope>`; another
  host's provider instance (e.g. `ollama-cloud/...`) runs on OpenCode from Claude Code too; each
  whole-branch round is written to the executor's ledger; the controller's class count decides the loop;
  the receipt rule excepts verify-loop commits; the `apply:` stub only names the section.
- Fable review round 2 (1 high, 9 low, all fixed): `INTEGRATION.md`'s Claude Code bullet and table follow
  the any-host order (design Decision 4 and plan Task 3 had kept the old per-host rule); commits that
  touch only the change folder are not re-reviewed; the whole-branch loop always has one re-review of
  round 1's fix, even with a cap of 1, and lists, not fixes, the last round's findings; the run mark is
  read from the recorded session checkout for every review once `apply.md` exists; batched tasks are
  `task <N>-<M>`; a Claude model id starts with `claude-` or is a Claude Code alias; manual
  implementation runs the whole-branch loop as 2b; the trial adds the alias and a Claude id under a
  foreign instance.
- Fable review: 3 rounds, clean (round 3: 0 critical, 0 high, 6 low, all fixed: the extra re-review at
  a cap of 1 applies only when round 1 has a critical or high finding; the manual fallback's line names
  the Apply reviews section and, without Superpowers, reviews an inline diff; `claudeAgent/<id>` from the
  owner is routed as a cell; the run mark path is part of the Review rule in design Decision 1 and plan
  Task 1).

- Apply, task 1.2 (trial, `host-mapping-trial.md`): OpenCode reads `#<effort>` as a model variant and
  rejects a model without it (`Variant unavailable`); such a run is rerun at once without `#<effort>`, not
  as the round's retry, and listed `Reviewer for <step>: <model> has no variant <effort>; ran without it`.
  Added to proposal, design Decision 1, the `artifact-and-head-review` spec, tasks 2.1 and the plan; no
  new planning review.

- Apply (subagent-driven-development; reviews under the pre-change schema, as plan.md says): tasks 1–4
  reviewed per task (Task 3: one fix round for the README cap sentence); whole-branch review 0 critical,
  2 high, 7 low, all fixed in one fix wave and re-reviewed (0 high, 1 low left).
  - Apply, final review: on a host with no CLI recipe in `INTEGRATION.md` (e.g. Cursor), apply reviewers
    on the session's own model use the host's in-session subagent tool, trusted, listed once; without
    this, 2a on Cursor would stop at every task review. Spec `apply-reviews` and design Decision 2 updated.
  - Apply, final review: an owner's two-part value is routed by the same instance order as a cell.
  - Apply, final review, left as they are: the Review rule's fallback sentence ("started by the session
    host's own recipe") does not point to the apply no-recipe exception; the variant rerun's "once per
    review" is in the rule only, not in spec and design; `proposal.md` does not mention the no-recipe
    exception.

- Head review (finalize step 9; reviewer claude-opus-5-5, session model, no run mark; the Fable
  instruction was for one planning review only): 1 round, clean (0 critical, 0 high, 5 low). The lows are
  left for a follow-up, not fixed after the review: the `openai/gpt-6.2-sol` example in `rules/review.md`
  omits `#<session effort>`; "the session's effort" is undefined when the child runs on the other host;
  a session resumed inside `.worktrees/<change>` runs the Review guard before step 0a notes the session
  checkout and so can miss the run mark; the `apply:` block's manual-fallback line lacks "If that file is
  missing, stop and report it."; the round-1 low-findings sentence of the whole-branch loop reads as
  contradictory.

- Merge with main (#11, verify checks the shipped tree; finalize monitoring rule, `git merge origin/main`):
  conflicts in `docs/project-layout.md` and the `shared-schema-rules` main spec, resolved by keeping
  both sides (`checked-tree.md` as the fourth rule file, and `review.md` also holding the apply reviews).
  #11's new Gate clause (a `Checked tree` in `verify.md`) came after this change passed its Gate and was
  archived; its `verify.md` predates it and is not redone.

- Head review after the merge (reviewer claude-opus-5-5, head 7ac54b6): 1 round, clean (0 critical, 0 high,
  1 low, left for a follow-up): the `<step>` list in the `artifact-and-head-review` spec and the Review
  rule lacks `task <N>-<M>`, which the `apply-reviews` spec and the Apply reviews section have.

- Merge with main (#13, check every fix made after the review cap): `rules/review.md`'s Review rule is
  now main's numbered steps, with this change's reviewer choice and host routing as step 1, and "the
  chosen reviewer" in place of "the cell" in steps 3, 7 and 8; the Apply reviews section names steps 6 to 9
  (fix after the cap, check round, stop for the owner, outcome) as not used in apply, and so does the
  `apply-reviews` main spec. The other conflicts (`INTEGRATION.md`, schema `README.md`,
  `docs/project-layout.md`, the `artifact-and-head-review` and `shared-schema-rules` main specs) keep both
  sides.

## Open Questions

- Whether a repository review launcher should be named by the rule (raidenyn/agentic-development-skills#145).
- Planning and head reviews on a host without a CLI recipe (e.g. Cursor) still stop at `cannot start`;
  only apply reviews got the subagent-tool exception.
