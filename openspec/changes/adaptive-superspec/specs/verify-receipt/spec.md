## ADDED Requirements

### Requirement: Verify checks the project's required checks
Verify SHALL run a sixth check, Project checks: the checks the repository documents as required for the change, each recorded in `verify.md` with its result for the checked tree. A result SHALL be produced after the checked-tree record, or be a current, trustworthy result for that same tree, whenever it was produced, cited with where it comes from. A required check that failed, is absent, or was produced for another tree SHALL make the Overall Decision FAIL. When the repository documents no required check, the check SHALL record that and pass. `PASS_WITH_WARNINGS` SHALL NOT be given for an unverified required check; it remains for warnings and for unverified checks that are not required. SuperSpec SHALL NOT name the tool that runs a project check: the repository says how to run it. Check 2 SHALL pass only when every box in `tasks.md` is ticked and carries its evidence reference.

#### Scenario: A16 repository-mandated script fails
- **WHEN** the repository requires a custom verification script and it fails on the checked tree
- **THEN** check 6 is FAIL, the Overall Decision is FAIL and the change stays open until the script passes

#### Scenario: Stale required result
- **WHEN** the only result of a required check was produced before the last code commit
- **THEN** it does not count, and check 6 is FAIL unless the check is run again for the checked tree

#### Scenario: Current result is cited
- **WHEN** a required check already ran for exactly the checked tree after the record
- **THEN** verify may cite that result with its source and not run the check again

#### Scenario: Result produced before the record for the same tree
- **WHEN** the repository's CI ran a required check on the commit whose tree is the checked tree, before verify recorded it, and nothing changed since
- **THEN** verify may cite that result with its source, and check 6 passes on it

#### Scenario: No documented check
- **WHEN** the repository documents no required check
- **THEN** check 6 records that none is documented and passes

#### Scenario: Tick without evidence
- **WHEN** a box in `tasks.md` is ticked and its line carries no evidence reference
- **THEN** check 2 does not pass

### Requirement: An unavailable prerequisite waits and consumes no iteration
When a required check cannot be run because a prerequisite is unavailable, verify SHALL record `Missing prerequisite: <what> — <recovery action>` in `verify.md` with Overall Decision FAIL. The convergence procedure SHALL then keep the work, attempt no fix, write no new receipt, stop and report to the owner. A session that resumes SHALL recheck the prerequisite first: while it is unavailable it SHALL stop again without a new iteration; once it is available, verify SHALL run again on the existing receipt, and ordinary convergence SHALL follow only if that run shows an actionable failure. This rule SHALL apply only to a report without a `revision pending:` reason: a report that carries both SHALL follow the revision state, the existing receipt SHALL NOT be verified again, and the prerequisite SHALL be rechecked by the verify of the next receipt. The absence of an optional tool SHALL NOT be a missing prerequisite.

#### Scenario: Required check needs an unreachable service
- **WHEN** a required integration check needs a service that is down
- **THEN** `verify.md` holds the `Missing prerequisite:` line, no fix is attempted, the iteration counter does not grow and the owner is told what is missing

#### Scenario: Prerequisite missing during a revision
- **WHEN** the report holds a `Missing prerequisite:` line and a `revision pending:` reason
- **THEN** the revision, the code and the next receipt are finished first and verify runs for that next receipt

#### Scenario: Prerequisite returns
- **WHEN** a resumed session finds the `Missing prerequisite:` line, no `revision pending:` reason, and the service is reachable again
- **THEN** verify runs again in the same iteration before any fix or new receipt

### Requirement: One failed verify consumes one iteration
During convergence for a FAIL, a failure traced to a ticked task SHALL untick that task and remove its evidence reference until it holds again. The next receipt SHALL be written exactly once for a failed verify, only when every box is ticked with its reference and the fixes are committed; whichever invocation reaches that point, the convergence loop or the apply-completed entry fired by the last tick, SHALL write it, and neither SHALL repeat a committed fix. A revision of a planning artifact made after a receipt exists and before `finalize.md` exists SHALL end with a new receipt iteration and a fresh verify; a PASS of an earlier iteration SHALL NOT count for it. When the `verify.md` of the receipt's iteration reads `FAIL` with a `revision pending:` reason, the verify step SHALL run no checks and SHALL overwrite nothing: it SHALL follow convergence for that FAIL, and the checks SHALL run only for the receipt of the next iteration.

#### Scenario: Re-ticking fires the completion action
- **WHEN** convergence unticks task 2.1, fixes it and ticks it again, and the completion action runs while the convergence loop is still active
- **THEN** exactly one receipt of the next iteration is written and the fix is not made twice

#### Scenario: Verify entered directly during a revision
- **WHEN** a session runs the verify step while `verify.md` of the receipt's iteration reads `FAIL` with `revision pending: specs`
- **THEN** no check runs and the report is not overwritten; the revision, the code and the next receipt are finished first

#### Scenario: Artifact revised after a PASS
- **WHEN** verify passed at iteration 2 and a spec is then revised before finalize starts
- **THEN** a receipt of iteration 3 is written and verify runs again before finalize

## MODIFIED Requirements

### Requirement: Verify runs its checks on the recorded tree
The `verify` instruction SHALL have the verifier, in the apply worktree (`apply.md`'s `Worktree`, or the
checkout holding `apply.md` when it no longer exists) and
before it invokes `openspec-verify-change`, record `git rev-parse HEAD` and the checked tree without
committing anything first; then invoke the skill and run all six checks there. Checks 1 to 5 SHALL each come from a command run or a file read after that record; for them a result from an earlier step, iteration or session, the skill's report included, SHALL NOT count. Check 6 SHALL follow "Verify checks the project's required checks", which also accepts a current, trustworthy result for the same tree. After the checks it SHALL compute the checked tree again; when it differs, the
Overall Decision SHALL be FAIL, and both convergence loops SHALL send that FAIL back through the apply
loop (find and commit or revert what changed the tree, write the receipt, verify again). Uncommitted
code other than this change's `apply.md`, `verify.md`, `tasks.md` and `brainstorm.md` SHALL stay a
check 5 FAIL, and verify SHALL NOT commit code. `verify.md` SHALL record the values as `Checked head` and `Checked tree`.

#### Scenario: A validate result from before a fix does not count
- **WHEN** `openspec validate --all --json` ran before the last code commit and verify is reached
- **THEN** the verify instruction requires running it again after the record, and `verify.md`'s check 1
  holds that run's result

#### Scenario: The record comes before the skill
- **WHEN** `openspec instructions verify` is read
- **THEN** the checked-tree record precedes the call to
  `openspec-verify-change`

#### Scenario: The tree changes during the checks
- **WHEN** the checked tree computed after the six checks differs from the recorded one
- **THEN** the Overall Decision is FAIL and the apply loop takes over

#### Scenario: Uncommitted code at the record
- **WHEN** a code file is modified and uncommitted when verify starts
- **THEN** verify does not commit it, and check 5 makes the Overall Decision FAIL

#### Scenario: The template carries the tree
- **WHEN** `templates/verify.md` is read
- **THEN** it has `Checked head` and `Checked tree` fields
