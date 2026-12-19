# artifact-and-head-review Specification

## Purpose
TBD - created by archiving change review-artifacts-and-head. Update Purpose after archive.

## Requirements

### Requirement: Planning artifacts are reviewed by a separate reviewer
The `proposal`, `design`, `specs`, `tasks` and `plan` artifacts SHALL be reviewed by a separate reviewer
by the shared Review rule, according to the change's review
mode: in `per-artifact` mode each in its own step once written, in `batch` mode together in the `plan`
step. Each of these steps' instructions SHALL carry a call to that rule specifying the step’s role. The review question SHALL ask whether the change can be implemented correctly from the files alone, whether the chosen approach is feasible on the evidence recorded in `brainstorm.md`, and whether the artifacts respect the constraints recorded there.
The Review rule SHALL name the round cap, the reviewer's fix after the cap and the listing under "Decided
without you". The `brainstorm` instruction SHALL NOT add a review; deciding the review mode is not a
review.

#### Scenario: Each planning step names the review
- **WHEN** `openspec instructions <artifact> --change <name>` is run for each of proposal, design,
  specs, tasks and plan in a repository using the schema
- **THEN** each output identifies its review role and resolves the shared rule specifying the round cap, the fix by the reviewer after the cap, and the
  listing under "Decided without you"

#### Scenario: Plan is reviewed before the hand-off
- **WHEN** the `plan` instruction is read
- **THEN** its review call, for either mode, comes before the instruction to go on to apply

#### Scenario: Review asks about feasibility and constraints
- **WHEN** a planning review round is started
- **THEN** its question covers implementability from the files alone, feasibility on the recorded evidence and respect for the recorded constraints

### Requirement: The head is reviewed before the pull request is marked ready
The `finalize` ship flow SHALL contain a step "Head review" after the draft is monitored until the ready
gate holds and before the step that marks the pull request ready, in every review mode. It SHALL review
`git diff origin/<base>...HEAD` after fetching the base, with the archived change folder, by the Review
rule delivered with the schema, asking whether the head implements the change
correctly and completely and is ready to merge.

#### Scenario: The head review reads the remote base
- **WHEN** the head review starts
- **THEN** it fetches `origin/<base>` and reviews `git diff origin/<base>...HEAD`, not the local base branch

#### Scenario: Head review in batch mode
- **WHEN** a change reviewed in `batch` mode reaches finalize
- **THEN** the head review runs as for any other change

### Requirement: The head review is recorded and resumable
Head review SHALL commit round fixes, including post-cap fixes and listings before checking, push once at the end, wait for the ready gate again and record the result in the PR orientation. Only `Head review: ` naming the current PR head counts, never `Head review stopped`; merged, closed or non-draft PRs are done. Later operations SHALL follow this ordering regardless of numbering. A moved PR head needs no new review only for clean merges without conflict; all other changes are reviewed again.

#### Scenario: Record format
- **WHEN** the gate holds again
- **THEN** record `Head review: <rounds> rounds, reviewer <model>, <outcome>, head <sha>` with the PR head, completed rounds excluding the check and the last completed reviewer including the check
- **AND** use `<session model> (fallback from <cell>)` for a fallback round, not a fallback used only for a fix without a subsequent check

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
- **WHEN** the head review's reviewer on the owner's model `<model>` failed twice and the
  session's model finished the review
- **THEN** the line reads `reviewer <session model> (fallback from <model>)`

#### Scenario: Automatic clean merge moves the head
- **WHEN** after the head review ends and tests, push and monitor hold the ready gate, the PR head
  differs from the reviewed head only by one or more clean base merges or push-retry pull-merges
  bringing remote commits, with no conflict resolution, no manual edits and no other first-parent changes
- **THEN** `git rev-list --first-parent --no-merges <reviewed>..<PR head>` is empty and each
  first-parent merge commit has empty `git show --format= --remerge-diff <merge>`, no new head review
  runs, and the normal `Head review:` line names the current PR head with the review's outcome

#### Scenario: Own fix or listing after the last round is the reviewed head
- **WHEN** the head review commits its own low-finding fix or listing after the last completed round
  and tests, push and monitor do not otherwise move the PR head
- **THEN** the reviewed head is local HEAD after those commits and before tests and push, and the
  normal `Head review:` line records it with no new head review

#### Scenario: Cleared stop commits its own fix before tests
- **WHEN** a cleared head stop commits its own check-round fix or listings with archived
  `brainstorm.md` carrying `check round: clean`
- **THEN** that commit is the reviewed head `<reviewed>` (local HEAD after the commit, before tests
  and push), and if tests, push and monitor leave the PR head there the normal `Head review:` line
  records it with no new head review

#### Scenario: Resumed clean cleared stop uses saved reviewed head
- **WHEN** a cleared head stop committed its listings with archived `brainstorm.md` carrying
  `check round: clean`, then a monitoring commit moved the PR head before the line was recorded,
  and the stop resumes
- **THEN** no check round reruns, `<reviewed>` is derived from the commit that wrote
  `check round: clean` (never current HEAD) using
  `git log --reverse --format=%H -S'check round: clean' <stopped sha>..HEAD -- <archived brainstorm> | head -1`, and
  after tests, push and monitor moved-head compares the PR head with `<reviewed>` and requires a
  new head review for the unreviewed monitoring fix before recording the line

#### Scenario: Conflict resolution moves the head
- **WHEN** the PR head after the head review includes a conflict-resolution commit made while
  resolving conflicts during a pull or merge
- **THEN** before round 1 of a new head review the flow fetches the feature branch, brings the
  checkout to the PR head and confirms `git rev-parse HEAD` equals `gh pr view <n> --json headRefOid`,
  stopping rather than reviewing a stale local diff, and the new review runs fresh rounds, check
  and stop rules and records its own outcome, reviewer model and current head only when eligible,
  with prior rounds not carried over

#### Scenario: Monitoring fix moves the head
- **WHEN** a monitoring code fix, comment or check fix, or other non-merge change moves the PR head
  after the head review
- **THEN** a new head review of the current head runs with fresh rounds before recording the line,
  and the recorded outcome, reviewer model and head are that new review's

#### Scenario: Unexpected head change needs review
- **WHEN** the current PR head differs from the reviewed head and the change is not proven to be an
  automatic clean merge under the rule above
- **THEN** the flow runs a new head review of the current head instead of treating the change as an
  automatic clean merge, and records only the reviewed head and its outcome

#### Scenario: Unchanged head after monitor
- **WHEN** tests, push and monitor leave the PR head equal to the reviewed head
- **THEN** the normal `Head review:` line is recorded with no new review

### Requirement: Rounds end on no open critical or high finding
In each round of a planning review or the head review the reviewer SHALL return findings classed critical, high or low (Superpowers' code
reviewer's Critical, Important and Minor), and the author SHALL fix the findings it accepts or record why
it rejects a critical or high one; the next round SHALL judge the fixes and rejections. The rounds SHALL
end after a round with no critical or high finding, which ends the review, or when the cap is reached,
after which the fix after the cap and the check round of "Any fix after the cap gets one check round"
follow. Apply reviews follow
the `apply-reviews` capability instead.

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
After the last round of a planning review or the head review (not an apply review, see
`apply-reviews`), every critical or high finding of that round the author did not fix, rejected ones
included, SHALL count as open. When one is open, the reviewer of the last completed round SHALL be started once more, allowed to
write, to fix it, as a separate child agent (trusted), and its fix SHALL be
checked for stray writes. When the
check finds none, the author SHALL check the fix once and the check round SHALL then run; the step SHALL
go on only when the check round finds no critical or high finding, or once the owner has cleared the
`open after check` stop, and SHALL list each such finding and
its fix under "Decided without you": in the change's `brainstorm.md` for planning, from which
finalize copies it into the pull request, and in the archived `brainstorm.md` and the PR body for the
head. When the check finds a stray write, the step SHALL NOT go on until the owner has cleared it. The fix SHALL count as failed only when its call fails
or cannot start, and a failed fix SHALL get the same one retry, fallback to the session's own model, listing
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
- **WHEN** the writable fix on the owner's model fails twice
- **THEN** the fix runs on a child on the session's own model, and the switch is listed

### Requirement: The fork lists the reviews as a difference from upstream
The published fork guide SHALL list the planning and head reviews as a difference from
upstream, including the review mode (batched or per-artifact review of planning artifacts), the reviewer
order (owner's instruction, session's model), the apply reviews and how to find the shared rule; its "Executors" entry SHALL no longer call the executors' reviews the only ones nor
say apply requests no extra review, and the schema's name, folder and `version: 6` SHALL stay unchanged.

#### Scenario: Fork section lists the reviews
- **WHEN** the published fork guide is read
- **THEN** it has an entry for the reviews by a separate reviewer that names the review mode, and the
  Executors entry does not say "the only ones"

#### Scenario: Fork section names the reviewer order and apply reviews
- **WHEN** the published fork guide is read
- **THEN** its Reviews entry names the owner's instruction and the session's model in that order and the apply reviews, and its Executors entry does not contain "requests no extra
  review"

### Requirement: The reviewer's fix is checked for stray writes
Before starting the writable fixer, the author SHALL name in its prompt the files or path scopes it may
change and SHALL record HEAD, the changed and untracked files and their content hashes, keeping the
record in the session or under `$(git rev-parse --git-dir)`, never in the worktree; after each attempt
of the fixer returns, failed ones included, it SHALL record them again and compare them with the
first record. A moved HEAD, or a file whose entry or hash changed and that the
prompt did not allow, SHALL be a stray write; gitignored files are out of scope. A stray write SHALL stop
the step whatever the decision policy says, and nothing SHALL be undone automatically.

#### Scenario: How the record is taken
- **WHEN** the record is taken
- **THEN** it holds `git rev-parse HEAD`, the entries of `git status --porcelain -z
  --untracked-files=all`, and the `git hash-object` of each file those entries list, `deleted` for a
  deleted one

#### Scenario: Allowed files
- **WHEN** the fix prompt is written
- **THEN** for the review of one planning artifact it allows the artifact under review (for `specs`, any
  file under `specs/`), `brainstorm.md` and any other artifact of the change a finding names, for a
  batched or catch-up review only the planning files under review (for the specs, any file under
  `specs/`) and `brainstorm.md`, and for the head
  review the files the findings name, the test directories the author names in the prompt, and the
  non-ignored files a test run creates, which the author names after running the tests once before the
  first record

#### Scenario: Fixer edits an extra file
- **WHEN** the fix prompt allows `design.md` and `brainstorm.md` and the fixer also changes
  `specs/x/spec.md`
- **THEN** the check reports `specs/x/spec.md` as a stray write and the step does not go on

#### Scenario: Failed attempt writes a stray file
- **WHEN** the fixer's first attempt changes a file the prompt did not allow and its call fails
- **THEN** the comparison after that attempt reports the stray write, the fix is not retried and the step does not go on

#### Scenario: Fix fails for good
- **WHEN** the fix, its retry and both attempts on the session's own model fail and no comparison finds a stray write
- **THEN** the step stops with `fix failed (<reason>)` in place of `stray write <files>` and waits for the owner's `, cleared`

#### Scenario: Fixer commits
- **WHEN** the fixer runs `git commit`, leaving `git status` clean
- **THEN** HEAD has moved, the check reports a stray write and the step does not go on

#### Scenario: Shared text
- **WHEN** the shared Review rule and finalize head review are read
- **THEN** the Review rule holds the record-and-compare text once, the planning reviews take their slots
  from the shared planning inputs, and finalize head review gives only the head's slots: the question asked,
  the inputs, the allowed files, the stop's record and its side effects, and where the listing goes

#### Scenario: Batched fix edits a file outside the review
- **WHEN** the fix after the cap of a batched review changes a file of the change that is not a planning
  file under review and not `brainstorm.md`
- **THEN** the check reports it as a stray write and the step does not go on

### Requirement: A planning stop is recorded and cleared by the owner
When a planning review stops after the cap (a stray write or `fix failed` by the reviewer's fix, or a
critical or high finding open after the check round), the author SHALL first list the stop list under
"Decided without you" in `brainstorm.md`: one entry per critical or high finding of the last round with
its state (`fixed by you: <files>`, with the commit for the head; `fixed by the reviewer: <files>`;
or `open`; a finding it rejected being
`fixed by the reviewer: <files>` when the reviewer's fix fixed it and otherwise `open`, with its reason
for rejecting it), the low findings it fixed after the cap, the reviewer in use and, for
`open after check`, the check round's critical and high findings, all marked as awaiting the owner. Every stop list, a replacement list written after a clear included, SHALL also name the round cap the review ran under, so that a later session records the review with that cap even if the owner's cap instruction has changed since. The
stop list SHALL be one block directly before its `Stopped:` entry; an entry belongs to the `Stopped:`
entry that follows it, and it SHALL name the reviewer in use. The stop of an `open after check` raised
after a clear SHALL list only the check round's critical and high findings, the reviewer in use and the cap in use, since
the last round's entries already carry the owner's call. A stop has a stop list when the block before it
names the reviewer in use, which no list written before this rule does (for the head, see "A stopped
head review blocks ready until the owner clears it"). It SHALL then write
`Stopped: <reason> in <artifact>` there, `<reason>` being `stray write <files> by the fix of <finding>`,
`fix failed (<reason>) by the fix of <finding>` or `open after check <findings>`, report it to the owner, and end the turn. `<artifact>` SHALL be the
artifact under review, or, for a batched or catch-up review, `batched review of <files>` or
`catch-up review of <files>` with the planning files the finding or findings name, else, for a stray
write or `fix failed`, the files the fixer reported changing, else the planning files under review; `<artifact>` is read from the last
` in ` of the line. The owner clears it by appending `, cleared` after dealing with it. The stop check,
defined once and invoked immediately after the question boundary of every step after brainstorm, SHALL handle the line before anything else, the Review guard
included (a stop made in the session and cleared mid-step: at that point). Without `, cleared` it SHALL
report the line and stop; an uncleared `Stopped:` entry SHALL win over a cleared one. With `, cleared`:
- a stray-write or `fix failed` entry: check the fix once, then run that review's check round from the
  stop list on the reviewer it records, with the Planning inputs of the stopped step (for a batched or
  catch-up review, those of that review) and the owner's call. On a clean check, in one edit list the check's findings, put `check round: clean` in place of the stop
  list's "awaiting the owner" marks and write the batched or catch-up result line when there is one, then
  replace the entry with the finding, the fix, the stray files and the owner's call
  (without the fix if the owner reverted it), and go on. On a check stop, in one edit call replace the
  entry with that record, the stop list entries' owner's call in place of their "awaiting the owner"
  mark, and then the new stop's list (the check round's critical and high findings, awaiting the owner)
  followed by the new `Stopped: open after check …` entry (if one call is not possible, add the new list
  and entry first), write no result line and stop. When the newer entry is later
  cleared, only it SHALL be processed; the older cleared entry SHALL be finished as its record without
  running its check again. If the check round fails for good, the entry SHALL stay as it is and the check round SHALL run again on
  resume; an entry whose stop list already carries `check round: clean`, or whose batched or catch-up
  result line is written, SHALL NOT be checked again: it is replaced and the step goes on.
- an `open after check` entry: run no check round, replace the entry with the findings, any change the
  owner made and the owner's call, and go on.
Whenever the stop check resolves an entry, the same edit SHALL replace the "awaiting the owner" mark of
each entry of that stop's list with the owner's call or the check's result (after a clean check on a
stray-write or `fix failed` clear, the edit before the entry's replacement does it). A stray-write or
`fix failed` stop without a stop list, written before this rule, SHALL be cleared as before it, with no check round, listing
`Cleared stop without a stop list: no check round` under "Decided without you". The stop check reads the
change's `brainstorm.md`, or the archived one once archived. The shared planning inputs SHALL invoke that same stop check for a stop cleared within the same session.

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

#### Scenario: Interrupted after a clean check round
- **WHEN** a cleared stray-write entry's stop list already carries the check's result in place of its
  "awaiting the owner" marks, or its batched or catch-up result line is written, and the entry was not
  yet replaced when the session was interrupted
- **THEN** the next stop check does not run the check round again; it replaces the entry and goes on

#### Scenario: Open after check cleared
- **WHEN** a `Stopped: open after check …` line ends in `, cleared`
- **THEN** no check round runs, the line is replaced with the findings, the owner's changes and call,
  the stop list's marks are replaced, and the step goes on

#### Scenario: Stop from before this rule
- **WHEN** a cleared `Stopped: stray write …` entry has no stop list
- **THEN** it is cleared as before this rule, with no check round, and that is listed

#### Scenario: Cap changed before the clear
- **WHEN** a batched review stopped under a cap of 2, the owner then named a cap of 4 and appended `, cleared`
- **THEN** the result line reads `Batched review: 2 rounds, <outcome>`, from the cap named in the stop list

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
the reviewer in use. It SHALL report it to the owner and end the turn. The parser SHALL
take `<stopped sha>` from the last `, head ` of the line; the `Head review:` line written after a check
round on a cleared line SHALL name the check round's reviewer as `<model>`. Listings the guard writes on
a cleared line SHALL be replaced or added, never added twice. The owner clears it by
appending `, cleared`. Finalize SHALL check for an uncleared line on every entry, before any step,
and handle cleared stops before any review round. First
confirm the session checkout is on the feature branch (the receipt's `Branch`); if not, that is a failed
step and it SHALL NOT switch. Go directly to the head review guard without rerunning or rechecking earlier steps.
The guard SHALL confirm `<stopped sha>` is an ancestor of HEAD; if not, an unknown commit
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
  `brainstorm.md` updated the same way. If the check round fails for good, the cleared line SHALL stay as it is; on resume the guard SHALL commit
  nothing already committed and run the check round again. The commit before the check round SHALL leave
  the marks in place; when the archived `brainstorm.md` committed since `<stopped sha>` already has
  `check round: clean` in place of them, the guard SHALL NOT run the check round again and SHALL go on with
  the tests and push, `<model>` being the reviewer of a committed `Reviewer for head:` listing of that
  check round, else the reviewer the stop list records.
- an `open after check` line: it SHALL run no check round, SHALL commit the uncommitted changes to the
  files named by the check round's critical and high findings and by the stop list's `open` entries, and
  the files the owner names in their call, with the archived
  `brainstorm.md`, list any other uncommitted non-ignored file under "Decided without you" without
  committing it, run the tests, push, wait for the ready gate and write
  `Head review: <rounds> rounds, reviewer <model>, owner cleared, head <current head>`.
Whenever a head stop is resolved, the "awaiting the owner" marks SHALL be replaced with the outcome or the
owner's call in both the PR body and the archived `brainstorm.md`. A stray-write or `fix failed` stopped
line without a stop list (no entry awaiting the owner names the reviewer in use), written
before this rule, SHALL be cleared as before it, with no check round, and listed. Draft PR creation SHALL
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

#### Scenario: Interrupted after a clean check round at the head
- **WHEN** the head review guard finds, on a cleared stray-write line, that the archived `brainstorm.md`
  committed since `<stopped sha>` has `check round: clean` in place of the stop list's marks
- **THEN** it runs no check round, runs the tests, pushes, waits for the ready gate and writes the
  `Head review:` line naming the check round's reviewer

#### Scenario: Open after check cleared at the head
- **WHEN** a `Head review stopped: … open after check …` line ends in `, cleared`
- **THEN** no check round runs; the owner's changes to the named files are committed with the archived
  `brainstorm.md`, other uncommitted files are listed and left, the tests run, the head is pushed, and
  the line becomes `Head review: <rounds> rounds, reviewer <model>, owner cleared, head <current head>`

#### Scenario: Head stop list names the cap
- **WHEN** a head review stops, or a replacement stop list is written after a clear
- **THEN** the entries awaiting the owner name the reviewer in use and the round cap the review ran under

### Requirement: Any fix after the cap gets one check round
When the round cap is reached on a round with a critical or high finding, the Review rule SHALL run one
more read-only round, the check round, after the author has fixed the findings it accepts and after the
reviewer's writable fix when one runs. The check round SHALL be a round in every other respect: the same
reviewer selection, `Verdict:` line, failed-round rule, retry, fallback and stop. Its inputs SHALL be the
caller's inputs plus each critical or high finding of the last round with its state (fixed by the author
or the reviewer, with the files; or open, with the reason when the author rejected it) and, as context only, the low
findings of that round the author fixed; after a cleared stop its inputs SHALL also hold the owner's
call (what of the reviewer's fix was kept, which findings were left open); its question SHALL be the caller's question plus whether each
fix resolves its finding without a new defect. A new critical or high finding anywhere in the inputs
SHALL count for the stop, related to the post-cap fixes or not; a finding the owner left open when
clearing a stop SHALL NOT count for the stop and SHALL be listed as already decided by the owner. A
finding counts as left open by the owner when its stop-list entry is still `open`, or its reviewer fix is
no longer there at the one check of the fix, unless the owner says they fixed it; then it SHALL be passed
as `fixed by the owner` and judged. After a clear the check round SHALL run on the reviewer the stop list
records; a recorded cell that cannot start SHALL be a failed round with the usual retry and fallback to the
current session's model, and a recorded fallback SHALL mean the current session's own model, whose failure
stops and asks. A check round that fails for good outside a cleared stop SHALL stop and ask; a batched,
catch-up or head review is then run again by its own resume rule, and a per-artifact planning review
SHALL list its fixes after the cap as unchecked under "Decided without you" before stopping. It SHALL NOT count in `<rounds>`; the head review line's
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
- **WHEN** the check round on the owner's model fails and its retry fails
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

### Requirement: A round without a verdict fails
In each round the reviewer SHALL be asked to end its answer with the line
`Verdict: <n> critical, <n> high, <n> low` as plain text with the numbers filled in; the check
removes Markdown emphasis, backticks and colour codes from the line. A round SHALL count as failed
when the reviewer call fails, when its last non-empty output line is not such a verdict, or when no child agent can be started on the reviewer's model and effort. A call
killed by the host's time limit SHALL NOT count as failed; it SHALL be rerun once, that rerun SHALL be
the round's retry, and if it is killed too the round has failed. A failed round SHALL give no findings, even if its output
contains some, SHALL NOT count toward the round cap or the head review's `<rounds>`, and SHALL NOT end the review as a round with no
critical or high finding. The rule SHALL be stated once, in the delivered shared Review rule, which every planning review (per artifact, batched or catch-up), every apply review (Apply reviews) and the head review (finalize step 9) follow; `schema.yaml` SHALL NOT repeat it.

#### Scenario: Provider error in the output
- **WHEN** the reviewer call fails with an error naming `ChatGPT usage limit reached`
- **THEN** the round has failed, its output is not read as findings and the round count does not grow

#### Scenario: Call returns but there is no verdict
- **WHEN** the reviewer call returns and its last non-empty output line is not a filled-in
  `Verdict:` line
- **THEN** the round has failed

#### Scenario: Extracted findings are empty
- **WHEN** a wrapper extracts no findings from a round whose reviewer call failed
- **THEN** the round is not taken as clean and the review does not end on it

#### Scenario: One statement of the rule
- **WHEN** the instructions of proposal, design, specs, tasks, plan, apply and the `apply:` block,
  including its step 2 stub for the executor's reviews, are searched for
  `Verdict: <n> critical, <n> high, <n> low`
- **THEN** none contains it, and `rules/review.md` does

### Requirement: Review child prompts carry one role marker
Every review child prompt and the writable post-cap fixer prompt SHALL carry exactly one role marker as its first non-whitespace line: `<!-- superspec:child-role=reviewer-docs -->`, `<!-- superspec:child-role=reviewer-implementation -->` or `<!-- superspec:child-role=writer -->`. Only that line counts; quoted material later is ignored, and other child prompts stay unmarked. Check rounds inherit the review's role; retries and fallbacks keep the failed child's role.

#### Scenario: Planning and breakdown review prompts
- **WHEN** Superspec starts a planning, batched, catch-up or breakdown review child
- **THEN** its prompt's first non-whitespace line is `<!-- superspec:child-role=reviewer-docs -->`

#### Scenario: Apply and head review prompts
- **WHEN** Superspec starts an apply task, apply whole-branch or head review child
- **THEN** its prompt's first non-whitespace line is `<!-- superspec:child-role=reviewer-implementation -->`

#### Scenario: Writable post-cap fixer prompt
- **WHEN** Superspec starts the writable post-cap fixer
- **THEN** its prompt's first non-whitespace line is `<!-- superspec:child-role=writer -->`

#### Scenario: First non-whitespace line only
- **WHEN** a prompt has leading whitespace and quotes or includes other role markers later in its text or inputs
- **THEN** only the first non-whitespace line counts, quoted material is ignored, and implementers or other child prompts stay unmarked

#### Scenario: Check round inherits the role
- **WHEN** a check round runs for a planning, batched, catch-up, breakdown or head review
- **THEN** its prompt uses that review's marker

#### Scenario: Retry and fallback keep the failed child's marker
- **WHEN** a review round's child fails and is retried or falls back
- **THEN** the retry and fallback prompts keep the review's marker
- **AND** when the writable post-cap fixer's child fails and is retried or falls back, its retry and fallback prompts keep `<!-- superspec:child-role=writer -->`

### Requirement: The ready gate waits on required checks for the current head
The ready gate SHALL hold only with no conflict, no unaddressed write-access comment, every required base check reported for the PR head, reading rulesets and classic protection together, and every check the repository documents as required holding for the current PR head commit. With no required base check and no documented required check, no check SHALL gate the PR and no check result SHALL be read. For base checks `gh pr checks <n> --required` SHALL gate: 0 green, 8 pending, 1 failing. The documented required set SHALL be read again from the repository at the PR head on every evaluation of the gate. A check in that set that the base branch enforces SHALL be covered by the base check wait. A check in that set that the forge reports and the base branch does not enforce SHALL be waited for and SHALL be green for the head. A check in that set that the forge does not report SHALL be run in the session checkout at the head commit and listed under "Decided without you" as `Project check: <name> passed at <head sha>`, in the pull request body only: nothing SHALL be committed for the listing, since a commit would move the head. A rewrite of the pull request body SHALL keep this line and the `Auto-merge not armed:` line, and a resumed evaluation of the gate SHALL run the check again and SHALL NOT rely on the listing. A result for another commit, the verify result included, SHALL NOT count. A failing check of the set SHALL be fixed as a failed required check. A check that is neither required by the base branch nor in the documented set SHALL NOT be waited for. The clean-merge exception of the head review SHALL NOT exempt a check from this rule.

#### Scenario: Base requires no checks
- **WHEN** the base branch's rulesets and classic protection require no status checks and the repository documents no required check
- **THEN** the ready gate reads no check result and holds when there is no conflict and no unaddressed write-access comment

#### Scenario: Required check not yet reported
- **WHEN** the base branch requires a check and no result for it is reported for the PR head
- **THEN** the ready gate waits until the required check is reported for the PR head before reading `gh pr checks <n> --required`

#### Scenario: Required checks are reported
- **WHEN** the base branch requires a check and it is reported for the PR head
- **THEN** the gate reads `gh pr checks <n> --required` and holds only on exit 0; exit 8 waits and exit 1 fails the gate

#### Scenario: Non-required check is pending or failing
- **WHEN** a check that is neither required by the base branch nor documented as required is still running or has failed
- **THEN** the ready gate does not wait for it and it does not gate the PR

#### Scenario: A11 documented check outside branch protection
- **WHEN** the repository documents a required script that the forge does not report, and verify ran it on the checked tree before the archive commit
- **THEN** the gate runs it again at the PR head commit and holds only when it passes there

#### Scenario: A11 changed head
- **WHEN** a monitoring fix moves the PR head after a documented check passed
- **THEN** the earlier pass does not count and the check must hold for the new head before the gate holds

#### Scenario: Base merge adds a required check
- **WHEN** a base merge brings a project rule that documents a new required check
- **THEN** the next evaluation of the gate includes that check

### Requirement: Monitoring fixes only failed required checks
Monitoring SHALL fix failed required checks, being those the base branch requires and those the repository documents as required, and SHALL NOT fix a failed check that is not required. A failed non-required check SHALL be listed under "Decided without you" in the pull request listing with no fix commit and SHALL NOT be raised to the owner as a warning or a question; a finding of such a check that shows a violated requirement SHALL be treated as required. An advisory finding SHALL NOT override a required failure. Conflict resolution and unaddressed write-access comment handling SHALL stay unchanged.

#### Scenario: Required check fails
- **WHEN** a check required by the base branch fails for the PR head
- **THEN** monitoring fixes it, commits the fix, runs the tests and pushes

#### Scenario: Non-required check fails
- **WHEN** a check that is not required fails and every required check passes
- **THEN** monitoring lists it in the pull request listing, makes no fix commit and sends the owner no warning

#### Scenario: Conflict or unaddressed comment
- **WHEN** the PR has a conflict or an unaddressed write-access comment
- **THEN** monitoring resolves conflicts or replies/resolves the thread as before

### Requirement: Auto-merge is armed only when the forge enforces every required check
Auto-merge SHALL be armed only when the base branch enforces every check in the repository's documented required set, with `--match-head-commit` for the gate head as before. Otherwise the pull request SHALL be marked ready without auto-merge and `Auto-merge not armed: <check> is not enforced by the base branch` SHALL be listed under "Decided without you" in the pull request body only, without a commit. An existing auto-merge request SHALL be withdrawn with `gh pr merge <n> --disable-auto` before the flow changes the head itself (a monitoring fix, a base merge or any other push) and whenever an evaluation of the gate finds a documented required check the base branch does not enforce; after the head change the gate SHALL be evaluated again and auto-merge armed again only when still eligible. When the request cannot be withdrawn, the pull request SHALL be returned to draft with `gh pr ready <n> --undo`; when that fails too, the flow SHALL stop and report to the owner.

#### Scenario: Documented check not enforced
- **WHEN** the repository documents a required check that the base branch does not enforce and the ready gate holds
- **THEN** the pull request is marked ready, auto-merge is not armed and the listing names the check

#### Scenario: Flow pushes a fix while auto-merge is armed
- **WHEN** auto-merge is armed and monitoring is about to push a fix
- **THEN** the request is withdrawn first, the fix is pushed, the gate is evaluated for the new head and auto-merge is armed again only if it is still eligible

#### Scenario: Request cannot be withdrawn
- **WHEN** withdrawing the auto-merge request fails
- **THEN** the pull request is returned to draft, and if that also fails the flow stops and reports to the owner

### Requirement: Reviewer and round cap come from the owner's instruction or defaults
The delivered shared reviewer rule SHALL choose the reviewer of every review, first that applies: (1) a reviewer the owner named for reviews, as a cell `<instance>/<model id>#<effort>` (only with all three parts, split at the first `/` and the last `#`) or a model id, alias or family name with an optional effort, a two-part value (split at the first `/`) being taken as instance and model id at the session's effort, holding for every later review of the change until the owner changes it unless the owner limited it; (2) a separate child agent on the session's own model. The rule SHALL NOT read a file that a harness or orchestrator writes and SHALL NOT branch on the environment that runs the session. Routing files and agent definitions (`AGENTS.md`, `CLAUDE.md`, a reviewer agent definition, a skill's model advice such as Superpowers' Model Selection) SHALL NOT count as the owner's instruction and SHALL NOT change the reviewer. The owner's instruction SHALL be listed once under "Decided without you" as `Reviewer: <used> for <scope> (owner instruction: "<words>")`, `<scope>` being `all reviews` or the reviews it was limited to (`planning reviews`, `apply reviews`, `head review`, an artifact id, or `this review`), a changed instruction adding a new line; a withdrawal SHALL be listed as `Reviewer: default for <scope> (owner instruction: "<words>")` and means no owner instruction for that scope; an instruction naming no model or family SHALL be listed as `Reviewer instruction not used: "<words>"` and not used; when the owner's messages are not visible the newest line whose scope covers the current review SHALL be taken as the owner's instruction, a `this review` line covering no later review.

The cap SHALL be a number of rounds the owner named for reviews, else 5, for every review except the apply phase's task reviews, which keep the executor's fix loop and cap (see `apply-reviews`). An owner-named cap SHALL be listed as `Review cap: <n> for <scope> (owner instruction: "<words>")`, with the scope values, the changed-instruction rule and the withdrawal form (`Review cap: default for <scope> (owner instruction: "<words>")`) of the `Reviewer:` line; when the owner's messages are not visible the newest `Review cap:` line whose scope covers the current review SHALL be the cap. The owner's model instruction SHALL NOT change the cap, and a cap instruction SHALL NOT change the reviewer.

An owner-named model given without an effort SHALL run at the session's effort where the environment exposes it, else without an effort setting. The choice SHALL hold except as "A failed reviewer is retried once, then replaced by the session's model" says. The reviewer SHALL be started as a separate child agent by whatever means the environment offers, with the model and effort passed as the owner gave them, read-only for rounds and allowed to edit for the fix, and the reviewer SHALL be trusted: the means is used as it is even where it cannot pin a model id or restrict writes. When no child can be started on the chosen model and effort, the round SHALL count as failed with reason `cannot start`.

#### Scenario: No owner instruction
- **WHEN** the owner named no reviewer and no cap
- **THEN** the agent runs at most 5 review rounds with a separate child agent on the session's own model

#### Scenario: Owner names the reviewer
- **WHEN** the owner wrote to run reviews on `<model>`
- **THEN** the reviews run on that model, the cap stays 5, and "Decided without you" lists `Reviewer: <model> for all reviews (owner instruction: "<words>")` once

#### Scenario: Owner names a three-part value
- **WHEN** the owner wrote to review with `<instance>/<model id>#high`
- **THEN** the value is read as instance, model id and effort, passed on as the owner gave it, and listed as written in the `Reviewer:` line

#### Scenario: Owner names a two-part value
- **WHEN** the owner wrote to review with `<instance>/<model id>`
- **THEN** the reviewer runs on that instance and model at the session's effort

#### Scenario: Owner names the cap
- **WHEN** the owner wrote to run at most 2 review rounds
- **THEN** every review except the apply task reviews runs at most 2 rounds, the reviewer is unchanged, and "Decided without you" lists `Review cap: 2 for all reviews (owner instruction: "<words>")`

#### Scenario: Owner limits the instruction to one review
- **WHEN** `brainstorm.md` lists `Reviewer: <model> for this review (owner instruction: "Review with <model>")`
- **THEN** a later apply or head review does not run on that model because of that line

#### Scenario: Owner withdraws the instruction
- **WHEN** `brainstorm.md` lists `Reviewer: <model> for all reviews (owner instruction: "...")` and, later, `Reviewer: default for all reviews (owner instruction: "go back to the default")`
- **THEN** the next review runs on the session's own model

#### Scenario: Resumed session reads the records
- **WHEN** a new session starts the apply phase and `brainstorm.md` lists a `Reviewer:` line and a `Review cap:` line for all reviews
- **THEN** its reviews run on the recorded model with the recorded cap

#### Scenario: Routing file names another reviewer
- **WHEN** the owner named no reviewer and the machine's `AGENTS.md` routes reviews to a reviewer agent on another model
- **THEN** the reviewer is a separate child agent on the session's own model, not the one the routing file names

#### Scenario: A file left by an orchestrator
- **WHEN** a file in the git directory names a review model and a round count
- **THEN** the rule does not read it, and the reviewer and cap come from the owner's instruction or the defaults

#### Scenario: Chosen model cannot be started
- **WHEN** no child agent can be started on the owner's model and effort
- **THEN** the round fails with reason `cannot start`, and the retry and the fallback follow

### Requirement: A failed reviewer is retried once, then replaced by the session's model
After a failed round the same reviewer SHALL be started once more for that round. When the retry also fails, the rest of that review SHALL run on a separate child agent on the session's own model and effort where the environment exposes it (else without an effort setting), whatever the chosen reviewer's model, with completed rounds still counted, and the switch SHALL be listed under "Decided without you", with the review's other listings, as `Reviewer for <step>: <reviewer> failed (<reason>); used <session model>`, `<reviewer>` being the owner's reviewer as used, `<step>` being the artifact id, `batched review` for the batched review, `catch-up review` for a catch-up review, `task <N>` for a task review of the apply phase (the plan's task number, or the `tasks.md` task id under the direct executor), `whole-branch review` for the apply phase's whole-branch review and its re-reviews, or `head`, `<session model>` the session's model id, and `<reason>` `error: <line>` (`<line>`, colour codes removed, the first line of the error or of the output starting with `Error`, else the first non-empty line), `timeout`, `no verdict` or `cannot start`. Each review SHALL start from the chosen reviewer (the owner's model) again. When a reviewer already on the session's own model (by default, by the fallback, or because the owner named it) fails a round and that round's retry, the review SHALL stop and ask the owner.

#### Scenario: Owner's model out of quota
- **WHEN** the owner named `<model>` for reviews, the session runs on another model, and both a round and its retry fail
- **THEN** the remaining rounds of that review run on a child on the session's own model, and "Decided without you" lists `Reviewer for <step>: <model> failed (<reason>); used <session model>`

#### Scenario: Next step tries the owner's model again
- **WHEN** the proposal review fell back and the design review starts
- **THEN** the design review's first round runs on the owner's model

#### Scenario: Retry succeeds
- **WHEN** a round fails and its retry returns a `Verdict:` line
- **THEN** the review goes on with the same reviewer and nothing is listed

#### Scenario: The session's model fails
- **WHEN** the owner named no reviewer, and the round and its retry on the session's own model both fail
- **THEN** the review stops and asks the owner

#### Scenario: Batched review fell back
- **WHEN** the batched review's reviewer on the owner's model fails a round and its retry
- **THEN** "Decided without you" lists `Reviewer for batched review: <model> failed (<reason>); used <session model>`
