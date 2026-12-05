## ADDED Requirements

### Requirement: Any fix after the cap gets one check round
When the round cap is reached on a round with a critical or high finding, the Review rule SHALL run one
more read-only round, the check round, after the author has fixed the findings it accepts and after the
reviewer's writable fix when one runs. The check round SHALL be a round in every other respect: the same
reviewer selection, `Verdict:` line, failed-round rule, retry, fallback and stop. Its inputs SHALL be the
caller's inputs plus each critical or high finding of the last round with its state (fixed by the author
or the reviewer, with the files; rejected, with the reason; or open) and, as context only, the low
findings of that round the author fixed; after a cleared stop its inputs SHALL also hold the owner's
call (what of the reviewer's fix was kept, which findings were left open); its question SHALL be the caller's question plus whether each
fix resolves its finding without a new defect. A new critical or high finding anywhere in the inputs
SHALL count for the stop, related to the post-cap fixes or not; a finding the owner left open when
clearing a stop SHALL NOT count for the stop and SHALL be listed as already decided by the owner. A
finding counts as left open by the owner when its stop-list entry is still `open`, or its reviewer fix is
no longer there at the one check of the fix, unless the owner says they fixed it; then it SHALL be passed
as `fixed by the owner` and judged. After a clear the check round SHALL run on the reviewer the stop list
records; a recorded cell that cannot start SHALL be a failed round with the usual retry and fallback to
the current session's model. It SHALL NOT count in `<rounds>`; the head review line's
`<model>` SHALL count it. Nothing SHALL be fixed after it. With no critical or high finding, its low
findings SHALL be listed under "Decided without you" where the caller lists, with each post-cap finding
and its fix, and the review SHALL end. With a critical or high finding, the review SHALL stop for the
owner with the reason `open after check <findings>`, `<findings>` being the findings' short names joined
by `; ` with no comma; its low findings SHALL then be listed with the stop list, not marked as awaiting
the owner. A review that ends on a round with no critical or high finding SHALL run no check
round, even when the author fixed low findings of that round.

#### Scenario: Author fixes the last round
- **WHEN** the cap is reached on a round with one high finding and the author fixes it
- **THEN** a check round runs on that fix, and the review ends `capped` only if the check round has no
  critical or high finding

#### Scenario: Check round finds the fix wrong
- **WHEN** the check round after the cap returns one high finding
- **THEN** nothing more is fixed, the review stops for the owner with `open after check <name>`, and the
  step does not go on

#### Scenario: Clean last round
- **WHEN** a round before or at the cap returns only low findings and the author fixes one of them
- **THEN** no check round runs and the outcome is `clean`

#### Scenario: Check round's reviewer fails
- **WHEN** the check round on the run mark's cell fails and its retry fails
- **THEN** the check round runs on a child on the session's own model and the switch is listed, as for
  any round

#### Scenario: Finding the owner left open
- **WHEN** the check round after a cleared stray-write stop raises again, as high, the finding the owner
  left open when clearing
- **THEN** it does not stop the review and is listed as already decided by the owner

#### Scenario: Check round not counted
- **WHEN** a head review with a cap of 5 reaches the cap, fixes and runs a clean check round
- **THEN** the line reads `Head review: 5 rounds, reviewer <model>, capped, head <sha>`, `<model>` being
  the check round's reviewer

## MODIFIED Requirements

### Requirement: Rounds end on no open critical or high finding
In each round the reviewer SHALL return findings classed critical, high or low (Superpowers' code
reviewer's Critical, Important and Minor), and the author SHALL fix the findings it accepts or record why
it rejects a critical or high one; the next round SHALL judge the fixes and rejections. The rounds SHALL
end after a round with no critical or high finding, which ends the review, or when the cap is reached,
after which the fix after the cap and the check round of "Any fix after the cap gets one check round"
follow.

#### Scenario: Clean round ends the review
- **WHEN** a round returns only low findings
- **THEN** the review ends and the step goes on

#### Scenario: Rejected finding
- **WHEN** the author rejects a critical finding with a reason
- **THEN** the next round judges it, and the review does not end on the round that raised it

#### Scenario: Cap reached with a high finding
- **WHEN** the cap is reached on a round with a high finding
- **THEN** the review does not end on that round: the fixes and the check round follow

### Requirement: The reviewer fixes once after the cap
After the last round, every critical or high finding of that round the author did not fix, rejected ones
included, SHALL count as open. When one is open, the reviewer of the last completed round SHALL be started once more, allowed to
write, to fix it, by the host's writable recipe, and its fix SHALL be checked for stray writes. When the
check finds none, the author SHALL check the fix once and the check round SHALL then run; the step SHALL
go on only when the check round finds no critical or high finding, or once the owner has cleared the
`open after check` stop, and SHALL list each such finding and
its fix under "Decided without you": in the change's `brainstorm.md` for planning, from which
finalize copies it into the pull request, and in the archived `brainstorm.md` and the PR body for the
head. When the check finds a stray write, the step SHALL NOT go on until the owner has cleared it. The fix SHALL count as failed only when its command exits
non-zero or cannot start, and a failed fix SHALL get the same one retry, fallback to the session's own model, listing
and stop as a failed round. The stray-write record SHALL be taken once before the fix's first attempt
and compared after every attempt, failed ones included; a stray write SHALL stop the step with no further
attempt, and the fix's fallback listing SHALL be written only after its last comparison. A fix that fails
for good with no stray write SHALL stop the step as a stray write does, with `fix failed (<reason>)` in
place of `stray write <files>` in the `Stopped:` or `Head review stopped` line, and SHALL be cleared the
same way.

#### Scenario: High finding open after the cap
- **WHEN** the cap is reached and a high finding is still open
- **THEN** the reviewer makes one fix, the fix is checked for stray writes and finds none, the author
  checks it once, the check round runs and finds no critical or high finding, the step goes on, and the
  finding and fix are listed under "Decided without you"

#### Scenario: Stray write after the cap
- **WHEN** the reviewer's fix after the cap changes a file its prompt did not allow
- **THEN** the step does not go on and the stop is recorded for the owner

#### Scenario: Fix run fails
- **WHEN** the writable fix on the run mark's model exits non-zero twice
- **THEN** the fix runs on a child on the session's own model, and the switch is listed

### Requirement: The head review is recorded and resumable
The head review SHALL commit each round's fixes, and the fixes after the cap with their listings before
the check round, push once at its end and wait for the ready gate again,
then record `Head review: <rounds> rounds, reviewer <model>, <outcome>, head <sha>` in the orientation section
of the PR body, where `<model>` is the reviewer of the last completed round, the check round included, written
`<session model> (fallback from <cell>)` when that round ran on the fallback (a fallback used only by a fix with no check round after it does not change it), and `<rounds>` counts completed rounds only, the check round excluded. It SHALL be done when that line names the PR's current head, or the PR is merged, closed
or no longer a draft. `<outcome>` SHALL be `clean`, `capped`, `fixed after cap` or `owner cleared`. Steps after it and every reference to the step range SHALL be renumbered.
Only a line starting `Head review: ` SHALL count as done; a `Head review stopped` line SHALL NOT.

#### Scenario: The outcome values
- **WHEN** the head review is recorded
- **THEN** `<outcome>` is `clean` when it ended on a round with no critical or high finding, `capped` when
  the cap was reached, the author fixed every critical or high finding of the last round (none open, no
  reviewer fix) and the check round found no critical or high finding, `fixed after cap` when the
  reviewer made the fix after the cap (kept by the owner when its stop was cleared) and the check round
  found no critical or high finding, and `owner cleared` when the owner cleared a stray-write or
  `fix failed` stop without keeping the reviewer's fix and the check round then found no critical or high
  finding, or cleared an `open after check` stop

#### Scenario: Ready waits for the head review
- **WHEN** the ready gate holds on a draft PR whose body has no `Head review: ` line for its current head
- **THEN** the flow runs the head review before marking the PR ready

#### Scenario: A fix during the head review
- **WHEN** the head review commits a fix
- **THEN** the fix is pushed, the ready gate must hold again, and the recorded head is the head after the
  last fix

#### Scenario: The check round sees the fixes after the cap
- **WHEN** the head review reaches the cap and the author fixes the last round's findings
- **THEN** those fixes and their listings are committed before the check round, so its
  `git diff origin/<base>...HEAD` shows them, and the tests and the one push run after the check round

#### Scenario: Resume after the head review
- **WHEN** the flow is entered in a fresh context and the PR body's `Head review: ` line names the current
  head
- **THEN** once the ready gate holds again, the head review counts as done and the flow marks the PR ready

#### Scenario: Head review fell back
- **WHEN** the head review's reviewer on `opencode/openai/gpt-6.2-sol#medium` failed twice and the
  session's model finished the review
- **THEN** the line reads `reviewer <session model> (fallback from opencode/openai/gpt-6.2-sol#medium)`

### Requirement: A planning stop is recorded and cleared by the owner
When a planning review stops after the cap (a stray write or `fix failed` by the reviewer's fix, or a
critical or high finding open after the check round), the author SHALL first list the stop list under
"Decided without you" in `brainstorm.md`: one entry per critical or high finding of the last round with
its state (`fixed by you: <files>`, with the commit for the head; `fixed by the reviewer: <files>`;
`rejected: <reason>`, only when no reviewer fix ran; or `open`; a finding it rejected being
`fixed by the reviewer: <files>` when the reviewer's fix fixed it and otherwise `open`, with its reason
for rejecting it), the low findings it fixed after the cap, the reviewer in use and, for
`open after check`, the check round's critical and high findings, all marked as awaiting the owner. The
stop list SHALL be one block directly before its `Stopped:` entry; an entry belongs to the `Stopped:`
entry that follows it, and it SHALL name the reviewer in use. The stop of an `open after check` raised
after a clear SHALL list only the check round's critical and high findings and the reviewer in use, since
the last round's entries already carry the owner's call. A stop has a stop list when the block before it
names the reviewer in use, which no list written before this rule does (for the head, see "A stopped
head review blocks ready until the owner clears it"). It SHALL then write
`Stopped: <reason> in <artifact>` there, `<reason>` being `stray write <files> by the fix of <finding>`,
`fix failed (<reason>) by the fix of <finding>` or `open after check <findings>`, report it to the owner
in the task thread, and end the turn. `<artifact>` SHALL be the
artifact under review, or, for a batched or catch-up review, `batched review of <files>` or
`catch-up review of <files>` with the planning files the finding or findings name, else, for a stray
write or `fix failed`, the files the fixer reported changing, else the planning files under review; `<artifact>` is read from the last
` in ` of the line. The owner clears it by appending `, cleared` after dealing with it. The stop check,
stated once in `openspec/schemas/superspec/rules/stop-check.md` and named by a stub right after the question
boundary stub of every step after brainstorm, SHALL handle the line before anything else, the Review guard
included (a stop made in the session and cleared mid-step: at that point). Without `, cleared` it SHALL
report the line and stop; an uncleared `Stopped:` entry SHALL win over a cleared one. With `, cleared`:
- a stray-write or `fix failed` entry: check the fix once, then run that review's check round from the
  stop list on the reviewer it records, with the Planning inputs of the stopped step (for a batched or
  catch-up review, those of that review) and the owner's call. On a clean check, write the batched or catch-up result line when
  there is one, then replace the entry with the finding, the fix, the stray files and the owner's call
  (without the fix if the owner reverted it), and go on. On a check stop, in one edit call replace the
  entry with that record, the stop list entries' owner's call in place of their "awaiting the owner"
  mark, and then the new stop's list (the check round's critical and high findings, awaiting the owner)
  followed by the new `Stopped: open after check …` entry (if one call is not possible, add the new list
  and entry first), write no result line and stop. When the newer entry is later
  cleared, only it SHALL be processed; the older cleared entry SHALL be finished as its record without
  running its check again. If the check round fails for good, the entry SHALL stay as it is and the check
  round SHALL run again on resume.
- an `open after check` entry: run no check round, replace the entry with the findings, any change the
  owner made and the owner's call, and go on.
Whenever the stop check resolves an entry, the same edit SHALL replace the "awaiting the owner" mark of
each entry of that stop's list with the owner's call or the check's result. A stray-write or
`fix failed` stop without a stop list, written before this rule, SHALL be cleared as before it, with no check round, listing
`Cleared stop without a stop list: no check round` under "Decided without you". The stop check reads the
change's `brainstorm.md`, or the archived one once archived. The Planning inputs section of
`rules/review.md` SHALL say the same for a stop cleared within the same session.

#### Scenario: Planning stop is visible to a fresh session
- **WHEN** a fresh session enters any step after brainstorm and `brainstorm.md` holds a `Stopped:` line
  without `, cleared`
- **THEN** it reports the line and stops, writing no artifact

#### Scenario: Planning stop clears
- **WHEN** a `Stopped: stray write …` line ends in `, cleared`
- **THEN** the author checks the fix once, runs the check round from the stop list, and on a clean check
  replaces the line with the finding, the fix, the stray files and the owner's call, and goes on

#### Scenario: Check after a cleared stop finds a defect
- **WHEN** the check round run after a cleared stray-write entry returns a high finding
- **THEN** one edit replaces the cleared entry with its record followed by
  `Stopped: open after check <name> in <artifact>`, and the step stops

#### Scenario: Open after check cleared
- **WHEN** a `Stopped: open after check …` line ends in `, cleared`
- **THEN** no check round runs, the line is replaced with the findings, the owner's changes and call,
  the stop list's marks are replaced, and the step goes on

#### Scenario: Stop from before this rule
- **WHEN** a cleared `Stopped: stray write …` entry has no stop list
- **THEN** it is cleared as before this rule, with no check round, and that is listed

### Requirement: A stopped head review blocks ready until the owner clears it
When the head review stops after the cap (the reviewer's fix makes a stray write or fails for good, or a
critical or high finding is open after the check round), it SHALL write no `Head review:`
line, SHALL commit nothing further, undo nothing, keep the PR a draft, SHALL write
`Head review stopped: <rounds> rounds, reviewer <model>, <reason>, head <stopped sha>` into the
orientation section, `<reason>` being `stray write <files>`, `fix failed (<reason>)` or
`open after check <findings>`, `<stopped sha>` being the HEAD of the record taken before the fixer
started, or HEAD at the check round for `open after check`, an older
`Head review:` line being removed (the author's fixes of the last round SHALL be committed before the
fixer's record is taken, so `<stopped sha>` holds them), and in the same edit SHALL write the stop list of "A planning stop is
recorded and cleared by the owner" under "Decided without you" in the PR body, marked as awaiting the
owner, in place of the former list of open findings and fixer files; the archived `brainstorm.md` SHALL
get the same list. At the head the entries marked "awaiting the owner" under "Decided without you" in the
PR body SHALL be the current stop's list, and a head stop SHALL have a stop list when those entries name
the reviewer in use. It SHALL report it to the owner in the task thread and end the turn. The parser SHALL
take `<stopped sha>` from the last `, head ` of the line; the `Head review:` line written after a check
round on a cleared line SHALL name the check round's reviewer as `<model>`. Listings the guard writes on
a cleared line SHALL be replaced or added, never added twice. The owner clears it by
appending `, cleared`. Finalize SHALL check for an uncleared line on every entry, before any step,
and step 9 SHALL handle a cleared one before any review round. With a cleared line, finalize SHALL first
confirm the session checkout is on the feature branch (the receipt's `Branch`); if not, that is a failed
step and it SHALL NOT switch. The flow SHALL then go straight to step 9's guard: no other earlier step is
run or rechecked. The guard SHALL first confirm that `<stopped sha>` is an ancestor of HEAD; if not, an unknown commit
included, that is a failed step: it SHALL change nothing, leave the line and report it. Then:
- a stray-write or `fix failed` line: it SHALL take the open and reviewer-fixed findings and the fixer's
  files from the stop list, SHALL commit only the fix's remaining changes (the fixer's listed files, the
  files those findings name and the stray files the owner keeps, less any stray file the owner drops) and
  the archived `brainstorm.md`, and SHALL then run the check round on that HEAD, on the reviewer the stop
  list records. On a clean check it SHALL commit the check's listings, run the tests, push, wait for the
  ready gate and write the `Head review:` line. On a check stop, one `gh pr edit` SHALL replace the cleared
  line with a new `Head review stopped … open after check …` line, give the resolved entries the owner's
  call in place of their "awaiting the owner" mark and add the new stop's list (the check round's
  critical and high findings and the reviewer in use) as awaiting the owner, with the archived
  `brainstorm.md` updated the same way. If the check round fails for good, the cleared line SHALL stay as
  it is; on resume the guard SHALL commit nothing already committed and run the check round again.
- an `open after check` line: it SHALL run no check round, SHALL commit the uncommitted changes to the
  files named by the check round's critical and high findings and by the stop list's `open` entries, and
  the files the owner names in their call, with the archived
  `brainstorm.md`, list any other uncommitted non-ignored file under "Decided without you" without
  committing it, run the tests, push, wait for the ready gate and write
  `Head review: <rounds> rounds, reviewer <model>, owner cleared, head <current head>`.
Whenever a head stop is resolved, the "awaiting the owner" marks SHALL be replaced with the outcome or the
owner's call in both the PR body and the archived `brainstorm.md`. A stray-write or `fix failed` stopped
line without a stop list (no entry awaiting the owner names the reviewer in use), written
before this rule, SHALL be cleared as before it, with no check round, and listed. Step 7 SHALL
keep the line when it rewrites the orientation section.

#### Scenario: Stopped head review is not done
- **WHEN** the PR body holds a `Head review stopped` line without `, cleared`, whatever head it names
- **THEN** the flow reports it again and stops: it starts no round and does not mark the PR ready

#### Scenario: Cleared stopped head review
- **WHEN** the PR body holds a `Head review stopped: … stray write …` line ending in `, cleared`
- **THEN** the flow takes the open and reviewer-fixed findings and the fixer's files from the stop list,
  checks the fix once against the worktree and the commits since `<stopped sha>`, commits the fix's
  remaining changes and the archived `brainstorm.md`, runs the check round, and on a clean check runs the
  tests, pushes, waits for the ready gate, and replaces the stopped line with `Head review: <rounds>
  rounds, reviewer <model>, fixed after cap, head <current head>`, listing the finding, fix, stray files
  and owner's call in the archived `brainstorm.md` and the PR body, where the outcome replaces the
  "awaiting the owner" mark

#### Scenario: Checkout without the stopped head
- **WHEN** the stopped line ends in `, cleared` and `<stopped sha>` is not an ancestor of HEAD, as in a
  fresh checkout that lacks the review's unpushed commits
- **THEN** the step fails: the line stays, nothing is committed or pushed and the PR stays a draft

#### Scenario: Cleared without the fix
- **WHEN** a stray-write stopped line ends in `, cleared` and neither the worktree nor the commits since
  `<stopped sha>` hold the fix (the owner dropped it, or a fresh checkout that has `<stopped sha>`)
- **THEN** the check round runs over the author's fixes, and on a clean check the flow replaces the
  stopped line with `Head review: <rounds> rounds, reviewer <model>, owner cleared, head <current head>`,
  lists the finding as left open by the owner with the stray files in the archived `brainstorm.md` and the
  PR body, and goes on to Ready

#### Scenario: Head check round stops
- **WHEN** the head review's check round returns a high finding
- **THEN** nothing further is committed or pushed, the PR stays a draft, and the orientation section
  reads `Head review stopped: <rounds> rounds, reviewer <model>, open after check <name>, head <HEAD>`
  with the stop list in the PR body marked as awaiting the owner

#### Scenario: Open after check cleared at the head
- **WHEN** a `Head review stopped: … open after check …` line ends in `, cleared`
- **THEN** no check round runs; the owner's changes to the named files are committed with the archived
  `brainstorm.md`, other uncommitted files are listed and left, the tests run, the head is pushed, and
  the line becomes `Head review: <rounds> rounds, reviewer <model>, owner cleared, head <current head>`
