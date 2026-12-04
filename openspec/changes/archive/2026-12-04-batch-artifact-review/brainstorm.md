## Design Summary

**Why.** Every planning artifact (proposal, design, specs, tasks, plan) is reviewed by a separate
reviewer as soon as it is written, for up to 5 rounds each (or the run mark's `reviewRounds`). For a
small or medium change that is five review loops before any code, which costs more time than it saves.
The owner wants the agent to decide, by a fixed framework, when a change is small enough to have all
planning artifacts reviewed once, together, after the plan.

**Goals**
- The agent picks the review mode itself, by criteria written in the schema; no owner question.
- Small changes get one batched review of all planning artifacts after the plan.
- The review rule and the question boundary each live in one file, not copied into every step.

**Non-goals**
- The head review in the ship flow (finalize step 9) is unchanged: always run, same rule.
- Reviewer choice, round cap, finding classes, the reviewer's fix after the cap and the listing under
  "Decided without you" are unchanged.
- No new artifact, no change to the artifact order or to `apply.requires`.

**Anti-goals**
- A big or risky change slipping into batch mode unnoticed. When any criterion fails or is unsure, the
  mode is per-artifact.

### Review mode (the framework)

Decided at the end of brainstorm, once the approach is agreed, and recorded as a "Review mode" entry in
`brainstorm.md` naming each criterion and whether it holds. The mode is `batch` only when every
criterion holds; a failed or unsure criterion means `per-artifact`:

1. **Scope**: 2 or fewer capabilities touched (new or modified).
2. **No breaking spec change**: no REMOVED or RENAMED requirements, no behaviour existing users rely on
   changes incompatibly.
3. **No migration**: no data, config or install migration, no rollback plan needed.
4. **Small work**: 8 or fewer `- [ ]` checkboxes in `tasks.md` (at brainstorm, the expected number).
5. **No sensitive area**: nothing touching security, permissions, money, data loss or irreversible
   actions, and nothing a specific row of the decision policy marks Ask or Stop (its catch-all row does
   not count). Without a readable policy only the named areas apply.

**Owner override.** A review mode the owner names, in the task file or during brainstorm, wins in
either direction; the criteria and the re-check do not change it. The agent cannot set an override.

**The entry.** The "Review mode" entry records the mode (`batch` or `per-artifact`), its source (`criteria`,
`owner (task file)` or `owner (brainstorm)`) and the result of each criterion. It is valid when it has
both a mode and a source and, for `batch` by criteria, every criterion holds. A
change whose `brainstorm.md` has no valid entry (in flight before the update, or the entry was removed)
is `per-artifact`. The re-check at tasks rewrites the entry when it switches the mode, naming the
criterion that failed.

**Listing.** The chosen mode, and an override when there is one, is also listed under "Decided without
you" so the PR shows it.

**Batch mode.** proposal, design, specs and tasks skip their own review. `plan` runs one review, before
the hand-off to apply (and before `task-run`'s phase report), with every planning artifact given to the
reviewer at once; findings may name any file and fixes keep the artifacts consistent. Same reviewer,
cap, classes, fix after the cap and listing as today. In a conductor run this is before `task-run`'s
phase report, which switches to the implement model.

**Re-check at tasks.** When `tasks.md` is written in batch mode (not set by an owner override), the
agent re-checks every criterion against the written artifacts. If one fails or is unsure, the mode switches
to per-artifact from there: proposal, design, specs and tasks get one catch-up review together (plus
plan when it is already written), otherwise plan is reviewed at its step. The switch is listed under "Decided without you".

### Shared rule files

OpenSpec 2.2.0 passes an instruction as a plain string, with no include or templating, and YAML anchors
cannot join a shared block to step-specific text. So the shared text moves to files in the schema
folder, which are copied with `schema.yaml`:

- `openspec/schemas/superspec/rules/review.md`: the review mode framework, the review rule (reviewer
  and cap from the run mark or defaults, rounds, classes, fix after the cap, listing), the batched
  review and the re-check. The head review in finalize uses its review rule section.
- `openspec/schemas/superspec/rules/question-boundary.md`: the "Question boundary" paragraph now
  repeated in proposal, design, specs, tasks, plan, apply, verify, finalize and the `apply:` block.

Each step keeps a stub of 2-3 lines that names the file, the step's role, and that the step is not done
until that rule has been followed, e.g. for `specs`:
"Review: before going on, follow `openspec/schemas/superspec/rules/review.md` for step `specs`. In
per-artifact mode this step is reviewed now; in batch mode `plan` reviews it."

## Alternatives Considered

### Alternative A: Rule text copied into each step, with a mode branch
- **Approach**: As today, the full review paragraph (and question boundary) stays in each step, with an
  added "skip in batch mode" branch.
- **Pros**: `openspec instructions <step>` shows the whole rule; matches the current spec.
- **Cons**: Five long review copies and nine question-boundary copies; every edit touches all of them.
- **Why not chosen**: The owner rejected it as hard to maintain.

### Alternative B: A new `review` artifact between plan and apply
- **Approach**: A `review.md` receipt records mode, criteria, rounds and outcome; apply requires it.
- **Pros**: The DAG enforces the review; outcome is easy to find.
- **Cons**: Changes the DAG for every change, `apply.requires`, `task-run`'s hand-off point and every
  step-range reference, for a record `brainstorm.md` already holds.
- **Why not chosen**: Too much churn for the gain.

### Alternative C: Generate the copies from one source
- **Approach**: A source fragment plus a script that expands it into `schema.yaml`, with a sync check.
- **Pros**: Each step's CLI output stays self-contained.
- **Cons**: Adds a build step to a schema people copy by hand.
- **Why not chosen**: Tooling cost; a rule file in the schema folder always resolves.

## Agreed Approach

Shared rule files with short stubs per step (the owner's pick), with the review mode decided by the
agent from the framework above (owner's pick: criteria, not an owner question or a setting). Unlike the
rejected "point to another step" option of `review-artifacts-and-head`, a file in the schema folder is
always on disk, also after archive and in a fresh session.

## Key Decisions

- The agent decides the review mode by criteria; any failed or unsure criterion means per-artifact.
- The mode is decided at the end of brainstorm and recorded in `brainstorm.md`.
- In batch mode the batched review runs in `plan`, before the hand-off.
- An owner-named mode wins in either direction; a missing entry means per-artifact.
- Every criterion is re-checked at tasks; a failed or unsure re-check switches to per-artifact with one
  catch-up review of proposal, design, specs and tasks (plus plan when it is already written).
- Specs review round 3: the guard is one Review guard section in `rules/review.md` (missing re-check,
  pending catch-up, missing batched review), run at `plan` before writing the plan and at apply; the
  re-check always records its result. An interrupted per-artifact plan review stays out of scope.
- Specs review round 2: a review guard at the start of apply runs a missing batched or pending catch-up
  review, because OpenSpec no longer shows the plan instruction once `plan.md` exists.
- The "Question boundary" paragraph moves to a shared file too (owner's request).
- Capabilities: `review-mode-selection` owns the criteria, the entry, the batched review and the
  re-check; `shared-schema-rules` owns the rule files and the stubs; `artifact-and-head-review` only says
  planning artifacts are reviewed by the review mode, and its scenario checks the stub.
- `rules/review.md` holds the shared rule (reviewer and cap, rounds, classes, fix after the cap) and the
  planning steps' shared inputs, question and listing location; finalize step 9 keeps its own.

## Decided without you

- The two shared files live under `openspec/schemas/superspec/rules/` as `review.md` and
  `question-boundary.md` (separate files so each stub points at exactly one rule).
- Design review round 1: the five planning steps share one "Planning inputs" section in
  `rules/review.md` instead of each keeping its own, since their inputs were identical.
- The agent decides the review mode without asking; an owner override counts only when the task file or
  the owner, unprompted, names a mode.
- Criterion 5 does not count policy rows that start "In a conductor run:", rows about PR comments or the
  catch-all row.
- Specs review round 1: the entry records `Batched review:` and `Catch-up review:` lines (pending or
  rounds and outcome) so an interrupted review resumes and the PR shows it.
- The head review keeps running in every mode and reads its rule from `rules/review.md`.
- Change name `batch-artifact-review`.
- Proposal review round 1: without a readable decision policy, criterion 5 is judged against the named
  sensitive areas rather than counted as unsure, so repositories without a policy (like this one) can
  still use batch mode.

- Planning was reviewed per artifact under the current schema (no run mark: session model, cap 5):
  proposal 3 rounds, design 2, specs 4, tasks 2, plan 3, each ending clean; every critical or high
  finding was fixed, none left open.

- Apply, Task 2 review: the Re-check's catch-up review also covers `plan.md` when it already exists;
  without that, a switch first made at apply left the plan never reviewed.
- Apply, Task 3 review: the proposal, design, specs, tasks and plan review stubs also say that a missing
  or invalid Review mode entry is `per-artifact`; without it a bad `batch` entry could skip reviews.

- Apply, live run (b): the switch to `per-artifact` must replace the whole Review mode entry at once
  and update the listed mode, after the agent made it in four edits.
- Apply, Task 4 review: the docs also say the owner can name a mode, and describe the switch and
  catch-up review at tasks.
- Apply, final review: the Review guard first finishes a half-made switch, and an owner may ask for
  `per-artifact` review after brainstorm (design and spec updated).
- Apply, final re-review, left as they are: with an owner source, a late switch written out of order and
  then interrupted can leave earlier artifacts unreviewed; other half-written states cost one extra
  review or leave the listing unclear; asking for `batch` after brainstorm is undefined; `plan.md` and
  `proof/instructions-diff.md` keep earlier wording. The final wording has no live run.
- Apply reviews ran on Opus (owner's request); live toy run (b) was repeated with `Skill` also allowed.
- Commits use the author identity of the repository's earlier local commits, set per command.

- Merge with main (owner's rules, `git merge origin/main`): main's `review-model-unavailable` and
  `contain-opencode-writable-fix` review rules now live in `rules/review.md`, word for word except what
  each caller supplies (inputs, question, `<step>`, files the fix may change, stop record and what
  follows `, cleared`, listing place); the head review's own text stays in finalize step 9. Main's
  `Stopped:` paragraph is `rules/stop-check.md`, with a stub after the question boundary in the nine
  places main had it. Decided without the owner:
  - A Batched or catch-up review that stops (stray write or `fix failed`) gets its line when the owner's
    `, cleared` is handled by the stop check: `<rounds>` the round cap, outcome `fixed after cap`, or
    `owner cleared` when no fix was kept; so the Review guard does not run the review again.
  - `<artifact>` in its `Stopped:` line is `batched review of <files>` or `catch-up review of <files>`,
    the planning files the finding names, so the entry shows which review stopped.
  - `<step>` in its `Reviewer for <step>:` listing is `batched review` or `catch-up review`.
  - `owner cleared` is an outcome value of the Review rule, so the `Batched review:` and
    `Catch-up review:` lines allow it.
  - The stop check runs before the Review guard (stub order in `plan`, `apply` and `apply:`, and a line
    in the Review guard section).
  - The head review's outcome values now point to the Review rule instead of repeating them; its
    `<rounds>` and `<model>` definitions stay in finalize.

- Shipping: the owner chose to port #5 and #6 and stop at a draft pull request; this flow does not mark
  it ready or arm auto-merge.

- Head review (low findings, both fixed): the owner's later `per-artifact` request always updates the
  listed mode, also before `proposal.md` exists; `proof/check.py` says it needs PyYAML.

- Head review on Fable (owner's request, at most 5 rounds; 2 low findings, both fixed after the round):
  a stopped batched or catch-up entry always names files; clearing it writes the review's result line
  before replacing the `Stopped:` entry.

## Open Questions

- None blocking. The thresholds (2 capabilities, 8 tasks) are a first guess and can be tuned in
  `rules/review.md` without touching the steps.
