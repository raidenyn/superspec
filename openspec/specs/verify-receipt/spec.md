# verify-receipt Specification

## Purpose

The verify step records the tree its checks ran on, finalize ships only that tree, and the receipts carry no typed times: a receipt's time is the time of the commits that changed it.

## Requirements

### Requirement: The checked tree is defined once
The schema folder SHALL contain `openspec/schemas/superspec/rules/checked-tree.md`, which defines the
checked tree of a checkout for a change: the hash `git write-tree` prints, at the checkout's top level,
for a temporary index under `$(git rev-parse --git-dir)` that was filled with `git read-tree HEAD` and
`git add -A`, then had `openspec/changes/<change-name>/apply.md`, `verify.md`, `finalize.md`,
`retrospective.md` and `brainstorm.md` removed with `git rm -r --cached --ignore-unmatch`. The commands
SHALL be chained so that a failed one prints no hash and the recipe exits non-zero; the temporary index
SHALL be deleted before and after, and the checkout's own index and working tree SHALL NOT change. The
`verify` instruction and finalize step 1 SHALL name this file, and `schema.yaml` SHALL NOT contain a copy
of the recipe.

#### Scenario: Committing the excluded files and the ticks keeps the hash
- **WHEN** the checked tree is computed with `apply.md`, `verify.md`, `brainstorm.md` and edited
  `tasks.md` uncommitted, and again after they are committed
- **THEN** both computations print the same hash, and `git status --porcelain` after the first one is
  unchanged by it

#### Scenario: A code commit changes the hash
- **WHEN** a file outside the five excluded files is changed and committed after the checked tree was
  computed
- **THEN** the checked tree computed again differs

#### Scenario: One copy of the recipe
- **WHEN** `schema.yaml` is searched for `GIT_INDEX_FILE`
- **THEN** there is no match, and `rules/checked-tree.md` contains it

### Requirement: Verify runs its checks on the recorded tree
The `verify` instruction SHALL have the verifier, in the apply worktree (`apply.md`'s `Worktree`, or the
checkout holding `apply.md` when it no longer exists) and
before it invokes `openspec-verify-change`, record `git rev-parse HEAD` and the checked tree without
committing anything first; then invoke the skill and run all five checks there, each from a command run
or a file read after that record. A result from an earlier step, iteration or session, the skill's report
included, SHALL NOT count. After the checks it SHALL compute the checked tree again; when it differs, the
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
- **THEN** the paragraph naming `rules/checked-tree.md` comes before the sentence that invokes
  `openspec-verify-change`

#### Scenario: The tree changes during the checks
- **WHEN** the checked tree computed after the five checks differs from the recorded one
- **THEN** the Overall Decision is FAIL and the apply loop takes over

#### Scenario: Uncommitted code at the record
- **WHEN** a code file is modified and uncommitted when verify starts
- **THEN** verify does not commit it, and check 5 makes the Overall Decision FAIL

#### Scenario: The template carries the tree
- **WHEN** `templates/verify.md` is read
- **THEN** it has `Checked head` and `Checked tree` fields

### Requirement: The finalize Gate ships only the checked tree
Finalize step 1 (Gate) SHALL, while no `finalize.md` exists here or archived, compute the checked tree
in the apply worktree and compare it with `verify.md`'s `Checked tree`; when there is no apply worktree,
the checkout holding `apply.md` SHALL stand in for it in every clause of the step, the clean-worktree
clause included, which SHALL name any file it finds. When the
session checkout is not the apply worktree and contains the worktree branch (`git merge-base
--is-ancestor <worktree branch> HEAD` there succeeds), the Gate SHALL compare `git rev-parse HEAD` of
the two. A missing `Checked tree`, or a different value or head, SHALL be a
failed step whose report names both values and says to write the receipt and run verify again, after
bringing the session checkout's commits and any uncommitted notes in its `brainstorm.md` into the apply
worktree for a head mismatch. While no `finalize.md`
exists here or archived and the session checkout is not the apply worktree, step 4 SHALL NOT be done
until the session checkout's HEAD equals the worktree branch's head, and a session checkout ahead of
it SHALL be a failed step with the Gate's report. While no `finalize.md` exists here or archived and the
session checkout is the apply worktree, step 4 SHALL NOT be done until its checked tree equals
`Checked tree`. Before any test, merge or commit, step 4 SHALL check the
tree again: in one checkout, its checked tree against `Checked tree`; in two, whether the session
checkout is ahead. The Gate's clean-worktree clause SHALL exempt
`brainstorm.md` as well as `retrospective.md`. Until step 4 is done, finalize SHALL note its calls in the
apply worktree's `brainstorm.md`, and step 4 SHALL commit a changed one there before its fast-forward;
later calls go into the session checkout's copy, which step 5 commits.

#### Scenario: Code committed in the apply worktree after verify
- **WHEN** a code fix is committed in the apply worktree after `verify.md` was written, and finalize is
  entered
- **THEN** the Gate fails, and the report gives the recorded and the current checked tree and says to
  verify again

#### Scenario: Code committed in the session checkout after step 4
- **WHEN** step 4 is done and a fix is then committed in the session checkout, which is not the apply
  worktree, and finalize is entered again before `finalize.md` exists
- **THEN** the Gate fails before any test runs because the two heads differ, and the report says to bring the session
  checkout's commits into the apply worktree, write the receipt and verify again

#### Scenario: Session checkout ahead at step 4
- **WHEN** step 3 pulled commits that contain the worktree branch and more, so step 4's fast-forward
  changes nothing
- **THEN** step 4 is a failed step, before step 5 runs, and its report gives both heads and the Gate's
  recovery

#### Scenario: Single checkout, step 3 pulled commits
- **WHEN** the session checkout is the apply worktree and step 3's pull brings in a commit that changes
  the checked tree
- **THEN** step 4 is not done, runs, and fails with the Gate's report before step 5 runs, also when finalize is entered again

#### Scenario: Step 4 stays done after the receipt
- **WHEN** `finalize.md` exists and the session checkout is ahead of the worktree branch by the receipt
  commit
- **THEN** step 4 is done and the flow resumes at the first later step not done

#### Scenario: Apply worktree removed
- **WHEN** the apply worktree no longer exists, its commits are in the session checkout holding
  `apply.md`, and that checkout is clean except `retrospective.md` and `brainstorm.md`
- **THEN** the Gate computes the checked tree there and holds when it equals `Checked tree`; any other
  file there, untracked ones included, is named in the report

#### Scenario: Only excluded files changed since verify
- **WHEN**, since the record, only this change's `apply.md`, `verify.md` and `brainstorm.md`, the
  `tasks.md` ticks that were in the working tree at the record (now committed), and an uncommitted
  `retrospective.md` have changed
- **THEN** the Gate's tree clause holds

#### Scenario: A call noted before the merge reaches the pull request
- **WHEN** the session checkout and the apply worktree are different checkouts and the Gate notes a call
  under "Decided without you" in the apply worktree's `brainstorm.md`
- **THEN** step 4 commits it before its fast-forward, the checked tree is unchanged, and the call appears
  in the archived `brainstorm.md`

#### Scenario: An older receipt
- **WHEN** `verify.md` has no `Checked tree` field and no `finalize.md` exists
- **THEN** the Gate fails and says to verify again

#### Scenario: After the receipt
- **WHEN** `finalize.md` exists, here or archived
- **THEN** the Gate compares neither the checked tree nor the heads

### Requirement: Receipts carry no typed times
`templates/apply.md`, `templates/verify.md` and `templates/finalize.md` SHALL NOT have an `Applied at`,
`Verified at` or `Finalized at` field or any other field for a time the agent types, and the `apply:`
block SHALL NOT ask for a timestamp in `apply.md`. Each of the three templates SHALL say that its times
are those of the commits that changed the file (`git log --follow --format=%cI -- <file>`).

#### Scenario: No time fields
- **WHEN** the three templates and `schema.yaml` are searched for `Applied at`, `Verified at`,
  `Finalized at`, `HH:mm` and `timestamp`
- **THEN** there is no match

#### Scenario: Where the time comes from
- **WHEN** a template's header is read
- **THEN** it names `git log --follow --format=%cI -- <file>` as the source of the receipt's times
