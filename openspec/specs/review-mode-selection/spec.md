# review-mode-selection Specification

## Purpose

How the Superspec schema decides between one batched review of the planning artifacts and a review per artifact, records that decision, and resumes interrupted reviews.

## Requirements

### Requirement: Brainstorm decides the review mode by criteria
The `brainstorm` instruction SHALL tell the agent, once the approach is agreed and before going on to the proposal, to decide the review mode itself, without asking the owner, by the shared review-mode criteria, and to write the Review mode entry in the change's `brainstorm.md`. The mode SHALL be `batch` when every criterion holds; a failed or unsure criterion SHALL make it `per-artifact`, with one sentence of evidence as its reason. The criteria SHALL be:
1. Downstream cost: no intermediate decision whose mistake would invalidate substantial downstream work.
2. Reversible: nothing difficult to reverse: no REMOVED or RENAMED requirement, no data, config or install migration, and no irreversible action.
3. No staged review required: nothing a row of `openspec/decision-policy.md` marks Ask or Stop for the change's planned work, and no owner instruction for staged review; rows about pull request comments and the catch-all row SHALL NOT count. Without a readable policy only an owner instruction SHALL count.

The number of capabilities and the number of tasks SHALL NOT be criteria.

#### Scenario: Small change gets batch
- **WHEN** a change has no decision that later work depends on heavily, no REMOVED or RENAMED requirement, no migration and nothing the policy marks Ask or Stop
- **THEN** the Review mode entry reads `Mode: batch` and `Source: criteria`, with every criterion `holds`

#### Scenario: Large but routine change
- **WHEN** a change touches 4 capabilities and expects 12 tasks, and every criterion holds
- **THEN** the mode is `batch`

#### Scenario: One failed criterion
- **WHEN** a change removes a requirement and meets every other criterion
- **THEN** the Reversible line reads `fails` with its reason and the mode is `per-artifact`

#### Scenario: Unsure criterion
- **WHEN** the agent cannot tell whether a change needs a config migration
- **THEN** the Reversible line is `unsure` and the mode is `per-artifact`

#### Scenario: Policy catch-all does not count
- **WHEN** the decision policy ends with a "No row fits → Ask" row and no other Ask or Stop row describes the change's planned work
- **THEN** criterion 3 holds

#### Scenario: No owner question
- **WHEN** the brainstorm step decides the review mode
- **THEN** the agent does not ask the owner which mode to use

### Requirement: The owner can override the review mode
A review mode SHALL count as an owner override only when the change's input, or the owner unprompted
during brainstorm, names `batch` or `per-artifact` for review. An override SHALL win over the criteria in
either direction, SHALL be recorded as `Source: owner (input)` or `Source: owner (brainstorm)`, and
SHALL NOT be changed by the re-check at tasks. The agent SHALL NOT set an override.
When the owner asks for `per-artifact` review after brainstorm while the mode is `batch`, the agent SHALL
set `Mode: per-artifact`, keeping `Source`; when `proposal.md` already exists it SHALL write
`Catch-up review: pending` and run the catch-up review over the planning artifacts written so far. Later
artifacts SHALL be reviewed at their steps.

#### Scenario: Task file forces per-artifact
- **WHEN** the change's input names `per-artifact` review for a change that meets every criterion
- **THEN** the entry reads `Mode: per-artifact` and `Source: owner (input)`

#### Scenario: Owner asks for per-artifact at specs
- **WHEN** the specs of a `batch` change are being written and the owner asks for per-artifact review
- **THEN** the entry reads `Mode: per-artifact` with its `Source` kept and `Catch-up review: pending`, the
  planning artifacts written so far get one catch-up review, and `tasks` and `plan` are reviewed at their
  steps

#### Scenario: Owner forces batch
- **WHEN** the owner, unprompted during brainstorm, asks for batch review of a change that removes a requirement
- **THEN** the entry reads `Mode: batch` and `Source: owner (brainstorm)`, and the re-check at tasks
  does not switch it

### Requirement: The Review mode entry
`openspec/schemas/superspec/templates/brainstorm.md` SHALL have a `## Review mode` section after "Work decisions" and before "Decided without you", holding a `Mode:` line (`batch` or `per-artifact`), a `Source:` line (`criteria`, `owner (input)` or `owner (brainstorm)`) and, for `Source: criteria`, one line per criterion with `holds`, `fails` or `unsure` and a reason. The entry SHALL be valid when `Mode` and `Source` carry one of their values and, for `Source: criteria` with `Mode: batch`, all three criterion lines read `holds`. A change whose `brainstorm.md` has no valid entry SHALL be `per-artifact`, and so SHALL an entry with a `Re-check: switched`, `Catch-up review:` or `Revision: pending` line, whatever `Mode:` says. The chosen mode, and an override when there is one, SHALL be listed under "Decided without you".

#### Scenario: Change in flight before the update
- **WHEN** a step reads a `brainstorm.md` that has no Review mode section, or one with the five earlier criterion lines
- **THEN** the change is reviewed `per-artifact`

#### Scenario: Batch with a failing line
- **WHEN** the entry reads `Mode: batch`, `Source: criteria` and one criterion line reads `unsure`
- **THEN** the entry is not valid and the change is reviewed `per-artifact`

#### Scenario: Mode reaches the pull request
- **WHEN** brainstorm records `Mode: batch`
- **THEN** "Decided without you" in `brainstorm.md` lists the batch mode, so finalize copies it into the PR body

### Requirement: Batch mode reviews all planning artifacts once in plan
In `batch` mode, `proposal`, `design`, `specs` and `tasks` SHALL NOT be reviewed in their own steps, and
`plan` SHALL run one Batched review: the Review rule with the Planning inputs covering proposal, design,
specs, tasks and plan, also asking whether they agree with each other; findings MAY name any of these
files. The Batched review SHALL end before the hand-off to apply.
It SHALL NOT re-check the criteria itself; the Review guard runs a missing re-check first. In
`per-artifact` mode each of these steps SHALL review its own
artifact as before.

#### Scenario: Batch change reaches plan
- **WHEN** `plan.md` is written for a change in `batch` mode
- **THEN** one reviewer reviews proposal, design, specs, tasks and plan together for at most the round
  cap, and only then does the step hand off

#### Scenario: Batch change at specs
- **WHEN** the specs of a change in `batch` mode are written
- **THEN** no review runs and the step goes on to the next artifact

#### Scenario: Per-artifact change
- **WHEN** the proposal of a change in `per-artifact` mode is written
- **THEN** it is reviewed by the Review rule with the Planning inputs before the step goes on

#### Scenario: Tasks-only plan in batch mode
- **WHEN** a tasks-only `plan.md` is written for a change in `batch` mode
- **THEN** the Batched review runs over proposal, design, specs, tasks and plan as for a detailed plan

### Requirement: Batch mode is re-checked at tasks and before apply
When `tasks.md` is written for a change in `batch` mode with `Source: criteria`, the agent SHALL re-check every criterion against the written artifacts before going on. The same Re-check SHALL run again at the start of apply while no `apply.md` exists, even when the entry reads `Re-check: holds`; it SHALL run once, after any Batched review still owed has its result and before the first task starts, and one that holds SHALL be recorded as `Re-check: holds (apply)`, so that a session resumed during implementation does not run it again. When a criterion fails or is unsure, the agent SHALL rewrite the entry to `Mode: per-artifact` (keeping `Source: criteria`), set that criterion's line to `fails` or `unsure` with the reason found, and add `Catch-up review: pending` and `Re-check: switched (<criterion>)`, all in one edit call that replaces the whole `## Review mode` section of `brainstorm.md`. If one call is not possible, the agent SHALL write `Catch-up review: pending` first and `Mode` after it. After the entry it SHALL update "Decided without you" (the listed mode to `per-artifact`, and the copies of both lines), then run one catch-up review by the Review rule with the Planning inputs covering those of proposal, design, specs, tasks and plan that exist, also asking whether they agree with each other, and review a `plan.md` not yet written at the `plan` step. A `Batched review:` line already recorded SHALL be kept when a later Re-check switches.

#### Scenario: Tasks outgrow batch
- **WHEN** `tasks.md` of a `batch` change contains a data migration task
- **THEN** the entry becomes `Mode: per-artifact`, its Reversible line reads `fails`, the switch is listed, proposal, design, specs and tasks get one catch-up review, and plan is reviewed at its step

#### Scenario: Unsure at tasks
- **WHEN** at tasks the agent cannot tell whether the change needs a config migration
- **THEN** the entry becomes `Mode: per-artifact`, its Reversible line reads `unsure`, `Catch-up review: pending` is written and the catch-up review runs

#### Scenario: Re-check holds
- **WHEN** every criterion still holds at tasks
- **THEN** the entry stays `Mode: batch` and tasks is not reviewed in its own step

#### Scenario: Switch first happens at apply
- **WHEN** a fresh session at apply finds `Mode: batch`, `Source: criteria`, `plan.md` written, no `Re-check:` line and a migration task in `tasks.md`
- **THEN** the catch-up review covers proposal, design, specs, tasks and plan before implementing

#### Scenario: Re-check before apply after an earlier hold
- **WHEN** the entry reads `Re-check: holds` and `Batched review: 2 rounds, clean`, no `apply.md` exists, and the plan now contains an irreversible step
- **THEN** the Re-check at the start of apply switches to `per-artifact`, the catch-up review covers all five artifacts before implementing, and the `Batched review:` line stays

#### Scenario: Re-check before apply holds
- **WHEN** the entry reads `Re-check: holds` and `Batched review: 2 rounds, clean`, no `apply.md` exists and every criterion still holds at the start of apply
- **THEN** the line becomes `Re-check: holds (apply)`, no further review runs and implementation starts

#### Scenario: Resumed during implementation
- **WHEN** the entry reads `Re-check: holds (apply)`, two tasks are ticked and no `apply.md` exists
- **THEN** the Re-check does not run again and apply continues at the first unticked task

### Requirement: Batched and catch-up reviews are recorded
The Review mode entry SHALL record the re-check as `Re-check: holds`, as `Re-check: holds (apply)` for the one at the start of apply, or as `Re-check: switched (<criterion>)`,
a batched review as `Batched review: <rounds> rounds, <outcome>` and a catch-up review as
`Catch-up review: pending` or `Catch-up review: <rounds> rounds, <outcome>`, `<outcome>` being `clean`,
`capped`, `fixed after cap` or `owner cleared` as the Review rule defines them, and `<rounds>` not
counting the check round. A batched or catch-up review that stops for the owner (a stray write or
`fix failed` after the cap, or a finding open after the check round) SHALL write no result line. When the
owner has cleared its `Stopped:` entry, the shared stop check SHALL write it, replacing
`Catch-up review: pending` or adding the `Batched review:` line, with the cap that review used as `<rounds>`
(the cap named in the stop list, else the `Review cap:` line whose scope covers the review, else 5):
- after a cleared stray-write or `fix failed` entry, only once the check round run from the stop list has
  found no critical or high finding, with `fixed after cap`, or `owner cleared` when no fix was kept; a
  check round that stops writes no result line; an entry with no stop list, written before this rule, is
  cleared as before it, with no check round, and gets its result line as before;
- after a cleared `open after check` entry, with `owner cleared`, running no check round.
These lines SHALL be copied under "Decided without you". The re-check SHALL write its line every time it
runs, and SHALL write `Catch-up review: pending` before it starts a catch-up review. When a review line
changes, its copy under "Decided without you" SHALL be replaced, not added to.

#### Scenario: Review shows in the pull request
- **WHEN** the batched review ends after 2 rounds with no critical or high finding
- **THEN** the entry and "Decided without you" read `Batched review: 2 rounds, clean`

#### Scenario: Pending line replaced in the listing
- **WHEN** a catch-up review marked `pending` ends after 3 rounds with no critical or high finding
- **THEN** the entry and "Decided without you" both read `Catch-up review: 3 rounds, clean`, with no
  `pending` line left

#### Scenario: Batched review capped after a clean check
- **WHEN** with a cap of 5 the batched review's fifth round has a high finding, the author fixes it and the
  check round finds no critical or high finding
- **THEN** the entry and "Decided without you" read `Batched review: 5 rounds, capped`

#### Scenario: Stopped batched review cleared with the fix
- **WHEN** with a cap of 5 the batched review's fix after the cap stopped on a stray write, the entry
  reads `Stopped: stray write <files> by the fix of <finding> in batched review of design.md`, and the
  owner keeps the fix and appends `, cleared`
- **THEN** the next step's stop check runs the check round; when it finds no critical or high finding,
  it records `Batched review: 5 rounds, fixed after cap` in the Review mode entry and under "Decided
  without you", replaces the entry, and the Review guard does not run the batched review again

#### Scenario: Stopped catch-up review cleared without the fix
- **WHEN** a catch-up review stopped with `fix failed (timeout)` and the owner appends `, cleared` without
  fixing the finding
- **THEN** the stop check runs the check round with the finding passed as left open by the owner, and on
  a clean check replaces `Catch-up review: pending` with `Catch-up review: <cap> rounds, owner cleared`
  and its copy under "Decided without you" likewise

#### Scenario: Catch-up review open after check cleared
- **WHEN** a catch-up review stopped with `open after check <name>` and the owner appends `, cleared`
- **THEN** the stop check runs no check round and replaces `Catch-up review: pending` with
  `Catch-up review: <cap> rounds, owner cleared`

#### Scenario: Re-check holds is recorded
- **WHEN** the re-check at tasks finds every criterion still holds
- **THEN** the entry gains `Re-check: holds`

### Requirement: A review guard resumes interrupted reviews
The distribution SHALL provide a shared review guard, and the `plan` step (before writing the plan) and the start of the apply phase (the `apply` artifact instruction and pre-flight of the `apply:` block) SHALL run it, after the shared stop check and entry check; the entry check SHALL also send any other entry to it when the Review mode entry holds a `Revision: pending` or `Catch-up review: pending` line. The guard SHALL, in order:
1. with a `Revision: pending` line, follow the revision procedure from its second step before any other item;
2. with `Source: criteria` and `tasks.md` present, finish a switch that is not finished: the entry has a `Re-check: switched` or `Catch-up review:` line and a part of the switch is missing from the entry or from "Decided without you", or the entry is no longer a valid `batch` entry while "Decided without you" still lists `batch` and no `Batched review:` line is recorded. It SHALL add every missing part, keep a recorded catch-up outcome, write `Catch-up review: pending` when none is recorded, and add no `Re-check: switched` line when every criterion holds;
3. in `batch` mode with `Source: criteria`, when `tasks.md` exists, run the Re-check when there is no `Re-check:` line, and also at the start of apply while no `apply.md` exists, no task is ticked and the entry holds no `Re-check: holds (apply)` line; with a ticked task and a plain `Re-check: holds` line it SHALL NOT run and SHALL record `Re-check: holds (apply)`;
4. when the entry reads `Catch-up review: pending`, run the catch-up review over those of proposal, design, specs, tasks and plan that exist;
5. in `batch` mode, when `plan.md` exists and there is no `Batched review:` line, run the Batched review.
Apply SHALL NOT implement before the guard has finished. An interrupted per-artifact review of `plan.md` SHALL be out of scope.

#### Scenario: Uncleared stop before the guard
- **WHEN** a fresh session at apply finds a `Stopped:` entry without `, cleared` from a batched review
- **THEN** it reports the entry and stops before the Review guard, which does not run the batched review

#### Scenario: Interrupted switch is finished by the guard
- **WHEN** a fresh session at `plan` finds `Source: criteria`, `tasks.md`, `Mode: per-artifact`, no `Re-check:` or `Catch-up review:` line and "Decided without you" still listing `batch`
- **THEN** the guard completes the entry and the listing, writes `Catch-up review: pending` and runs the catch-up review before the plan is written

#### Scenario: Interrupted before the re-check
- **WHEN** a fresh session at `plan` finds `Mode: batch`, `Source: criteria`, `tasks.md` with a migration task and no `Re-check:` line
- **THEN** the guard runs the Re-check, which switches to `per-artifact` and runs the catch-up review before the plan is written

#### Scenario: Interrupted batched review
- **WHEN** a fresh session at apply finds `plan.md` written, `Mode: batch`, `Re-check: holds` and no `Batched review:` line
- **THEN** the guard runs the Re-check again and, when it holds, the Batched review before implementing

#### Scenario: Interrupted catch-up review at plan
- **WHEN** a fresh session at `plan` finds `Catch-up review: pending` and no `plan.md`
- **THEN** the guard runs the catch-up review over proposal, design, specs and tasks before the plan is written, and `plan.md` is reviewed once written

#### Scenario: Interrupted catch-up review at apply
- **WHEN** a fresh session at apply finds `Catch-up review: pending` and `plan.md` written
- **THEN** the guard's catch-up review covers proposal, design, specs, tasks and plan before implementing

#### Scenario: Interrupted revision
- **WHEN** a fresh session finds `Revision: pending design.md, specs (interface changed)` and only `design.md` has been rewritten
- **THEN** the guard rewrites the specs, replaces the line with `Catch-up review: pending` and runs the catch-up review, and no review runs on the unrevised specs

#### Scenario: Pending line found at verify
- **WHEN** the verify step starts and the entry reads `Catch-up review: pending`
- **THEN** the entry check runs the guard, and the catch-up review finishes before verify goes on

### Requirement: A revision after a review is recorded and reviewed
When a planning artifact must be revised after its review has a result (a `Batched review:` or `Catch-up review:` result line, or its own per-artifact review), the agent SHALL follow the delivered revision procedure, each step one edit:
1. before revising, when `apply.md` exists, first make `verify.md` read, for the receipt's iteration, Overall Decision `FAIL` with the reason `revision pending: <artifacts> (<reason>)`, changing only the decision and adding that line in a report of that iteration so its recorded failures are kept, and replacing a missing report or one of an older iteration; then set `Mode: per-artifact` in the Review mode entry, keeping `Source`, and write `Revision: pending <artifacts> (<reason>)` naming every artifact to be revised; when the revision follows a changed decision, assumption or rule, this line SHALL be written before, or in the same edit as, the Outcome section is brought back to `ready`;
2. when `apply.md` exists and `verify.md` does not hold that FAIL for the receipt's iteration, establish it first; then rewrite the named artifacts by the writing part of their step instructions only, entering no step: no step entry, review guard or planning review runs for these rewrites; a resumed session first compares each named artifact with the recorded reason and rewrites those that still need it;
3. when all are rewritten, replace the line with `Catch-up review: pending`, replacing an earlier catch-up result line, list `Revision: <artifacts> after <review> (<reason>)` and the `per-artifact` mode under "Decided without you", the listing ending with `, receipt iteration <n>` when `apply.md` exists, `<n>` being the receipt's iteration at that moment, and run the catch-up review over the planning artifacts that exist.

No planning, Batched or catch-up review SHALL be dispatched while a `Revision: pending` line exists. A `Batched review:` line SHALL be kept. Fixes made inside a review's own rounds SHALL NOT be revisions. An affected planning artifact whose review has no result yet SHALL NOT be a revision only when a named review will still cover it: the Batched review not yet recorded in `batch` mode, a `Catch-up review: pending`, or the own review of the step now running. In every other case, such as a per-artifact review that was interrupted and whose step has been left, its rewrite SHALL be a revision with the pending line and the catch-up review. An artifact that such a review will still cover SHALL get no `Revision: pending` line and no catch-up review of its own: while the outcome is `ready` the agent SHALL rewrite it by the writing part of its step instruction before it writes any further artifact or dispatches any review, and the review still owed for it, the Batched review included, SHALL review it as rewritten. A resumed session SHALL compare each existing artifact that has no review result with the Outcome section, the Key Decisions and the Work decisions lines and SHALL rewrite one that contradicts them before any other planning work. Raising Design to `detailed` after an inline `design.md` exists, or Planning to `detailed` after a tasks-only `plan.md` exists, SHALL be a revision of that artifact and of the artifacts that depend on it, for each of them whose review has a result; one whose review has no result yet SHALL be rewritten under the rule for unreviewed artifacts above, which takes precedence. The `Revision: <artifacts> after <review> (<reason>)` listing of step 3 SHALL mark the revision as done: a `revision pending:` FAIL in `verify.md` without a `Revision: pending` line SHALL restart the revision from step 1 only when no such listing exists for the same artifacts, the same reason and the receipt's current iteration; a listing of an earlier iteration, or one without an iteration, SHALL NOT count, so a later revision for the same reason is carried out and reviewed again. With the listing of the current iteration and a catch-up result line, only the code, the next receipt and verify remain. A revision made after `apply.md` exists and before `finalize.md` exists, the artifact-level fix of verify convergence included, SHALL end with the remaining code changes, a new receipt iteration and a fresh verify. A revision made after a task has been ticked and before `apply.md` exists SHALL keep the ticks and evidence references of `tasks.md` through the rewrite, SHALL untick every task whose outcome or evidence it affects and remove that task's reference, and SHALL add new work as unticked tasks; apply SHALL resume at the first unticked task after the catch-up review, and no receipt SHALL be written before every box is ticked again.

#### Scenario: Constraint found after a clean Batched review
- **WHEN** the entry reads `Batched review: 2 rounds, clean` and a newly applicable rule requires a detailed design and a rewritten plan
- **THEN** the agent writes `Revision: pending design.md, plan.md (<reason>)` first, rewrites both, then writes `Catch-up review: pending` and the catch-up review reviews the rewritten artifacts

#### Scenario: Interrupted before the rewrite
- **WHEN** the session ends after `Revision: pending` is written and before any artifact is rewritten
- **THEN** the next entry runs the guard, which rewrites the artifacts before any review, and the old files are not reviewed as if revised

#### Scenario: Outcome is not restored first
- **WHEN** an assumption is invalidated after the specs have a review result and the agent settles a new approach
- **THEN** `Revision: pending` naming the affected reviewed artifacts exists before or together with `Outcome: ready`

#### Scenario: Unreviewed artifact is rewritten, not revised
- **WHEN** the mode is `batch`, the specs are written, no planning review has a result and an assumption behind the specs is invalidated
- **THEN** no `Revision: pending` line is written; after the outcome is `ready` again the specs are rewritten before `tasks.md` is written, and the Batched review reviews the rewritten specs

#### Scenario: Interrupted between the two records
- **WHEN** a receipt exists, the session ends after `Revision: pending` is written, and `verify.md` still reads PASS
- **THEN** the guard sets `verify.md` to `FAIL` with `revision pending:` before it rewrites anything

#### Scenario: Interrupted after the FAIL, before the pending line
- **WHEN** `verify.md` reads `FAIL` with `revision pending: specs (retry limit changed)` and the Review mode entry has no `Revision: pending` line
- **WHEN** "Decided without you" has no `Revision: specs after` listing for it with the receipt's current iteration
- **THEN** convergence writes the pending line from the artifacts and reason in that FAIL line and continues the revision

#### Scenario: Resumed after the catch-up review, before the next receipt
- **WHEN** `verify.md` reads `FAIL` with `revision pending: specs (retry limit changed)`, "Decided without you" lists `Revision: specs after batched review (retry limit changed), receipt iteration 2`, the receipt is of iteration 2, and the entry holds a catch-up result line, `owner cleared` included
- **THEN** the revision and its review are done: no pending line is written and no review runs again; the session makes the remaining code changes, writes the next receipt and verifies

#### Scenario: Same reason at a later iteration
- **WHEN** the receipt is of iteration 3, `verify.md` reads `FAIL` with `revision pending: specs (retry limit changed)`, no `Revision: pending` line exists and the only listing reads `Revision: specs after batched review (retry limit changed), receipt iteration 2`
- **THEN** the revision is not done: convergence writes the pending line, the specs are rewritten and a catch-up review runs

#### Scenario: Design raised before any review
- **WHEN** the mode is `batch`, an inline `design.md` exists, no planning review has a result and Design is raised to `detailed`
- **THEN** `design.md` is rewritten in detail with no `Revision: pending` line and the Batched review reviews it

#### Scenario: Interrupted per-artifact review, then the artifact is raised
- **WHEN** the mode is `per-artifact`, a tasks-only `plan.md` was written, its review has no result, the plan step has been left and Planning is raised to `detailed` at apply
- **THEN** the rewrite is a revision: `Revision: pending plan.md (<reason>)` is written and the catch-up review reviews the rewritten plan before any executor starts

#### Scenario: Scope grows after two tasks are ticked
- **WHEN** two tasks are ticked with evidence, no `apply.md` exists and a grown scope changes the specs and the outcome of the second task
- **THEN** the rewritten `tasks.md` keeps the first tick, the second task is unticked without its reference, the new work is added unticked, and no receipt is written until every box is ticked

#### Scenario: Revision after a PASS
- **WHEN** verify passed at iteration 2, no `finalize.md` exists and a spec must be revised
- **THEN** step 1 sets `verify.md` to `FAIL` with `revision pending: specs`, and finalize is not reached until a receipt of iteration 3 and its verify exist

### Requirement: After the ship flow has started nothing is revised in place
The ship Gate SHALL hold only when the Review mode entry has no `Revision: pending` and no `Catch-up review: pending` line. Once `finalize.md` exists, here or archived, no planning artifact SHALL be rewritten. When the entry check then finds an outcome that needs an owner decision, a planning artifact that would need revising, or a pending line, the flow SHALL withdraw an armed auto-merge request and return the pull request to draft, SHALL set the `Outcome:` line of `brainstorm.md`, or of its archived copy, to `awaiting-owner` naming the finding, SHALL write nothing but that record, and SHALL stop and report to the owner what was found. That file is outside the checked tree, and the record makes the entry check stop every later session until the owner answers. The remedy SHALL be the owner's choice: a follow-up change through the normal flow, or closing the pull request. The owner's choice of a follow-up SHALL be recorded as an owner entry in Key Decisions naming the finding and the follow-up change, and that entry SHALL return the outcome to `ready` for that finding.

#### Scenario: Assumption invalidated after archive
- **WHEN** the change is archived, its pull request is ready, and the entry check finds a recorded assumption contradicted
- **THEN** auto-merge is withdrawn, the pull request returns to draft, no archived spec is edited and the owner is told

#### Scenario: Resumed after a ship stop, owner has not answered
- **WHEN** a new session resumes a change whose archived `brainstorm.md` reads `Outcome: awaiting-owner` naming a finding of the ship flow, and Key Decisions holds no owner entry for it
- **THEN** the session stops again, marks nothing ready and arms no auto-merge

#### Scenario: Gate with pending work
- **WHEN** finalize reaches the Gate and the entry reads `Catch-up review: pending`
- **THEN** the Gate does not hold until the review is recorded
