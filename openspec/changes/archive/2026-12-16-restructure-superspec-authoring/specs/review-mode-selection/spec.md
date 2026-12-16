## MODIFIED Requirements

### Requirement: Brainstorm decides the review mode by criteria
The `brainstorm` instruction SHALL tell the agent, once the approach is agreed and before going on to
the proposal, to decide the review mode itself, without asking the owner, by the shared review-mode criteria, and to write the Review mode entry in the change's
`brainstorm.md`. The mode SHALL be `batch` only when every criterion holds; a failed or unsure criterion
SHALL make it `per-artifact`. The criteria SHALL be:
1. Scope: 2 or fewer capabilities touched, new or modified.
2. No breaking spec change: no REMOVED or RENAMED requirement and no incompatible change of behaviour
   existing users rely on.
3. No migration: no data, config or install migration and no rollback plan needed.
4. Small work: 8 or fewer `- [ ]` checkboxes in `tasks.md` (at brainstorm, the expected number).
5. No sensitive area: nothing touching security, permissions, money, data loss or irreversible actions,
   and nothing a row of `openspec/decision-policy.md` marks Ask or Stop; rows that start "In a conductor
   run:", rows about PR comments and the catch-all row SHALL NOT count. Without a readable
   policy only the named areas SHALL apply.

#### Scenario: Small change gets batch
- **WHEN** a change touches 1 capability, has no REMOVED or RENAMED requirement, no migration, an
  expected 5 tasks and no sensitive area
- **THEN** the Review mode entry reads `Mode: batch` and `Source: criteria`, with every criterion
  `holds`

#### Scenario: One failed criterion
- **WHEN** a change touches 3 capabilities and meets every other criterion
- **THEN** the mode is `per-artifact`

#### Scenario: Unsure criterion
- **WHEN** the agent cannot tell whether a change needs a config migration
- **THEN** that criterion is `unsure` and the mode is `per-artifact`

#### Scenario: Policy catch-all does not count
- **WHEN** the decision policy ends with a "No row fits → Ask" row and no other Ask or Stop row
  describes the change's planned work
- **THEN** criterion 5 holds when the change touches none of the named areas

#### Scenario: No owner question
- **WHEN** the brainstorm step decides the review mode
- **THEN** the agent does not ask the owner which mode to use

### Requirement: Batched and catch-up reviews are recorded
The Review mode entry SHALL record the re-check as `Re-check: holds` or `Re-check: switched (<criterion>)`,
a batched review as `Batched review: <rounds> rounds, <outcome>` and a catch-up review as
`Catch-up review: pending` or `Catch-up review: <rounds> rounds, <outcome>`, `<outcome>` being `clean`,
`capped`, `fixed after cap` or `owner cleared` as the Review rule defines them, and `<rounds>` not
counting the check round. A batched or catch-up review that stops for the owner (a stray write or
`fix failed` after the cap, or a finding open after the check round) SHALL write no result line. When the
owner has cleared its `Stopped:` entry, the shared stop check SHALL write it, replacing
`Catch-up review: pending` or adding the `Batched review:` line, with the cap that review used as `<rounds>`
(the run mark's `reviewRounds`, else 5; the current cap if a changed run mark hides it):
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
The distribution SHALL provide a shared review guard, and the `plan` step (before invoking
superpowers:writing-plans) and the start of the apply phase (the `apply` artifact instruction and
pre-flight of the `apply:` block) SHALL run it, after the shared stop check. The guard SHALL, in order:
1. with `Source: criteria` and `tasks.md` present, finish a switch that is not finished: the entry has a
   `Re-check: switched` or `Catch-up review:` line and a part of the switch is missing from the entry or
   from "Decided without you", or the entry is no longer a valid `batch` entry while "Decided without you"
   still lists `batch` and no `Batched review:` line is recorded. It SHALL add every missing part, keep a
   recorded catch-up outcome, write `Catch-up review: pending` when none is recorded, and add no
   `Re-check: switched` line when every criterion holds;
2. in `batch` mode with `Source: criteria`, when `tasks.md` exists and there is no `Re-check:` line, run
   the Re-check;
3. when the entry reads `Catch-up review: pending`, run the catch-up review over those of proposal,
   design, specs, tasks and plan that exist;
4. in `batch` mode, when `plan.md` exists and there is no `Batched review:` line, run the Batched
   review.
Apply SHALL NOT implement before the guard has finished. An interrupted per-artifact review of `plan.md`
SHALL be out of scope.

#### Scenario: Uncleared stop before the guard
- **WHEN** a fresh session at apply finds a `Stopped:` entry without `, cleared` from a batched review
- **THEN** it reports the entry and stops before the Review guard, which does not run the batched review

#### Scenario: Interrupted switch is finished by the guard
- **WHEN** a fresh session at `plan` finds `Source: criteria`, `tasks.md`, `Mode: per-artifact`, no
  `Re-check:` or `Catch-up review:` line and "Decided without you" still listing `batch`
- **THEN** the guard completes the entry and the listing, writes `Catch-up review: pending` and runs the
  catch-up review before superpowers:writing-plans

#### Scenario: Interrupted before the re-check
- **WHEN** a fresh session at `plan` finds `Mode: batch`, `Source: criteria`, `tasks.md` with 11
  checkboxes and no `Re-check:` line
- **THEN** the guard runs the Re-check, which switches to `per-artifact` and runs the catch-up review
  before superpowers:writing-plans

#### Scenario: Interrupted batched review
- **WHEN** a fresh session at apply finds `plan.md` written, `Mode: batch`, `Re-check: holds` and no
  `Batched review:` line
- **THEN** the guard runs the Batched review before implementing

#### Scenario: Interrupted catch-up review at plan
- **WHEN** a fresh session at `plan` finds `Catch-up review: pending` and no `plan.md`
- **THEN** the guard runs the catch-up review over proposal, design, specs and tasks before
  superpowers:writing-plans, and `plan.md` is reviewed once written

#### Scenario: Interrupted catch-up review at apply
- **WHEN** a fresh session at apply finds `Catch-up review: pending` and `plan.md` written
- **THEN** the guard's catch-up review covers proposal, design, specs, tasks and plan before
  implementing
