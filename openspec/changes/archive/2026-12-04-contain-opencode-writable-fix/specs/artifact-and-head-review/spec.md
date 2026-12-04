## ADDED Requirements

### Requirement: The writable fix leaves nothing running after it returns
The fork's `INTEGRATION.md` SHALL give, for Claude Code and OpenCode, a recipe for the writable fix after
the cap under which nothing the fixer started can still write to the worktree once the command returns,
and SHALL say why. Where the trial finds no setting that stops a leak on a host (Claude Code after a hard
kill, SIGKILL), `INTEGRATION.md` SHALL say so for that host, and that the stray-write check sees only
writes made before it runs. Each recipe SHALL be backed by the trial recorded in the change folder as
`writable-fix-trial.md`.

#### Scenario: OpenCode fixer recipe
- **WHEN** `openspec/schemas/superspec/INTEGRATION.md` › Reviewer restriction › OpenCode is read
- **THEN** its writable fix runs `opencode run --standalone` with a fixer agent defined through
  `OPENCODE_CONFIG_CONTENT`, not the machine's `build` agent on the shared service, and the section
  states that a session on the shared service outlives the CLI and a standalone one ends with it

#### Scenario: Background work does not outlive a contained fixer
- **WHEN** a probe fixer that is a host's recipe with its containment setting kept and only its
  `edit`/`bash` narrowing dropped (shell and subagents allowed) starts a background shell and a background subagent that write after a delay, then stops, on a host
  whose recipe `INTEGRATION.md` records as contained
- **THEN** no file is written to the worktree after the command returns, while the old OpenCode recipe
  (the trial's control), which on a normal return also waits for its background jobs, does write after
  the CLI is gone when a follow-up is sent after the session goes idle or when the CLI is killed; where the containment setting refuses the background route, the
  trial records the refusal as the containment result

### Requirement: The OpenCode fixer is narrowed
The OpenCode fixer agent SHALL deny everything except `read`, `glob`, `grep`, `edit` and the `bash`
commands the fix needs, so the subagent tool is denied. A plugin-provided tool may stay listed despite
the map, and `INTEGRATION.md` SHALL say so. `INTEGRATION.md` SHALL give a form with `<needed commands>` and a planning form with
`bash` denied. Where the trial shows the `bash` pattern map is not honored under `--standalone`, `bash`
SHALL be denied entirely and `INTEGRATION.md` SHALL say so; the author then runs the tests after the
fix, as step 9 already does. On every host the fixer's allowed commands
SHALL NOT include `git` commands that change the repository.

#### Scenario: Narrowed shell
- **WHEN** the OpenCode fixer runs a command its `bash` rules do not allow
- **THEN** the harness refuses it

### Requirement: The reviewer's fix is checked for stray writes
Before starting the writable fixer, the author SHALL name in its prompt the files or path scopes it may
change and SHALL record HEAD, the changed and untracked files and their content hashes, keeping the
record in the session or under `$(git rev-parse --git-dir)`, never in the worktree; after the fixer
returns it SHALL record them again. A moved HEAD, or a file whose entry or hash changed and that the
prompt did not allow, SHALL be a stray write; gitignored files are out of scope. A stray write SHALL stop
the step whatever the decision policy says, and nothing SHALL be undone automatically.

#### Scenario: How the record is taken
- **WHEN** the record is taken
- **THEN** it holds `git rev-parse HEAD`, the entries of `git status --porcelain -z
  --untracked-files=all`, and the `git hash-object` of each file those entries list, `deleted` for a
  deleted one

#### Scenario: Allowed files
- **WHEN** the fix prompt is written
- **THEN** for planning it allows the artifact under review (for `specs`, any file under
  `specs/`), `brainstorm.md` and any other artifact of the change a finding names, and for the head
  review the files the findings name, the test directories the author names in the prompt, and the
  non-ignored files a test run creates, which the author names after running the tests once before the
  first record

#### Scenario: Fixer edits an extra file
- **WHEN** the fix prompt allows `design.md` and `brainstorm.md` and the fixer also changes
  `specs/x/spec.md`
- **THEN** the check reports `specs/x/spec.md` as a stray write and the step does not go on

#### Scenario: Fixer commits
- **WHEN** the fixer runs `git commit`, leaving `git status` clean
- **THEN** HEAD has moved, the check reports a stray write and the step does not go on

#### Scenario: Shared text
- **WHEN** the six "Separate review" paragraphs are compared
- **THEN** the five planning copies are identical, and the head copy shares their record-and-compare
  text and differs only in its slots: the question asked, the inputs, the allowed files, the stop's record and
  its side effects, and where the listing goes

### Requirement: A planning stop is recorded and cleared by the owner
When a planning fix stops on a stray write, the author SHALL write
`Stopped: stray write <files> by the fix of <finding> in <artifact>` under "Decided without you" in `brainstorm.md`,
report it to the owner in the task thread, and end the turn. The owner clears it by appending
`, cleared` after dealing with the stray writes. The "Question boundary" paragraph that opens every step
after brainstorm SHALL handle the line before anything else: without `, cleared`, report it and stop;
with `, cleared`, check the fix once, replace the line with the finding, the fix, the stray files and
the owner's call (without the fix if the owner reverted it), and go on. The guard reads the change's
`brainstorm.md`, or the archived one once archived. The planning "Separate review" copies SHALL say the same for a stop cleared
within the same session.

#### Scenario: Planning stop is visible to a fresh session
- **WHEN** a fresh session enters any step after brainstorm and `brainstorm.md` holds a `Stopped:` line
  without `, cleared`
- **THEN** it reports the line and stops, writing no artifact

#### Scenario: Planning stop clears
- **WHEN** the `Stopped:` line ends in `, cleared`
- **THEN** the author checks the fix once, replaces the line with the finding, the fix, the stray files
  and the owner's call, and goes on

### Requirement: A stopped head review blocks ready until the owner clears it
When the reviewer's fix after the cap makes a stray write, the head review SHALL write no `Head review:`
line, SHALL commit nothing further, undo nothing, keep the PR a draft, SHALL write
`Head review stopped: <rounds> rounds, reviewer <model>, stray write <files>, head <stopped sha>` into the
orientation section, `<stopped sha>` being the HEAD of the record taken before the fixer started and an older
`Head review:` line being removed, and in the same edit SHALL list each open finding and the files the fixer
reported under "Decided without you" in the PR body, marked as awaiting the owner, report it to the owner
in the task thread and end the turn. The owner clears it by
appending `, cleared`. Finalize SHALL check for an uncleared line on every entry, before any step,
and step 9 SHALL handle a cleared one before any round. With a cleared line, finalize SHALL first
confirm the session checkout is on the feature branch (the receipt's `Branch`); if not, that is a failed
step and it SHALL NOT switch. The flow SHALL then go straight to step 9's guard: no other earlier step is
run or rechecked. The guard SHALL first confirm that `<stopped sha>` is an ancestor of HEAD; if not, an unknown commit
included, that is a failed step: it SHALL change nothing, leave the line and report it. It SHALL take the
findings and the fixer's files from that listing, SHALL commit only the fix's remaining changes (the fixer's
listed files, the files the findings name and the stray files the owner keeps, less any stray file the owner
drops) and the archived `brainstorm.md`, and SHALL replace the "awaiting the owner" mark
with the outcome. Step 7 SHALL keep the line when it rewrites the orientation section.

#### Scenario: Stopped head review is not done
- **WHEN** the PR body holds a `Head review stopped` line without `, cleared`, whatever head it names
- **THEN** the flow reports it again and stops: it starts no round and does not mark the PR ready

#### Scenario: Cleared stopped head review
- **WHEN** the PR body holds a `Head review stopped` line ending in `, cleared`
- **THEN** the flow takes the finding and the fixer's files from the entries marked as awaiting the owner,
  checks the fix once against the worktree and the commits since `<stopped sha>`, commits the fix's
  remaining changes (the fixer's listed files, the files the findings name and the stray files the owner
  keeps, less any stray file the owner drops) and the archived `brainstorm.md`, runs the tests, pushes, waits for the
  ready gate, and replaces the stopped line with `Head review: <rounds> rounds, reviewer <model>, fixed
  after cap, head <current head>`, listing the finding, fix, stray files and owner's call in the archived
  `brainstorm.md` and the PR body, where the outcome replaces the "awaiting the owner" mark

#### Scenario: Checkout without the stopped head
- **WHEN** the stopped line ends in `, cleared` and `<stopped sha>` is not an ancestor of HEAD, as in a
  fresh checkout that lacks the review's unpushed commits
- **THEN** the step fails: the line stays, nothing is committed or pushed and the PR stays a draft

#### Scenario: Cleared without the fix
- **WHEN** the stopped line ends in `, cleared` and neither the worktree nor the commits since
  `<stopped sha>` hold the fix (the owner dropped it, or a fresh checkout that has
  `<stopped sha>`)
- **THEN** the flow replaces the stopped line with
  `Head review: <rounds> rounds, reviewer <model>, owner cleared, head <current head>`, lists the finding
  as left open by the owner with the stray files in the archived `brainstorm.md` and the PR body, and
  goes on to Ready

## MODIFIED Requirements

### Requirement: The reviewer fixes once after the cap
After the last round, every critical or high finding of that round the author did not fix, rejected ones
included, SHALL count as open. When one is open, the reviewer SHALL be started once more, allowed to
write, to fix it, by the host's writable recipe, and its fix SHALL be checked for stray writes. When the
check finds none, the author SHALL check the fix once; the step SHALL then go on and list each such
finding and its fix under "Decided without you": in the change's `brainstorm.md` for planning, from which
finalize copies it into the pull request, and in the archived `brainstorm.md` and the PR body for the
head. When the check finds a stray write, the step SHALL NOT go on until the owner has cleared it.

#### Scenario: High finding open after the cap
- **WHEN** the cap is reached and a high finding is still open
- **THEN** the reviewer makes one fix, the fix is checked for stray writes and finds none, the author
  checks it once, the step goes on, and the finding and fix are listed under "Decided without you"

#### Scenario: Stray write after the cap
- **WHEN** the reviewer's fix after the cap changes a file its prompt did not allow
- **THEN** the step does not go on and the stop is recorded for the owner

### Requirement: The head review is recorded and resumable
The head review SHALL commit each round's fixes, push once at its end and wait for the ready gate again,
then record `Head review: <rounds> rounds, reviewer <model>, <outcome>, head <sha>` in the orientation section
of the PR body. It SHALL be done when that line names the PR's current head, or the PR is merged, closed
or no longer a draft. `<outcome>` SHALL be `clean`, `capped`, `fixed after cap` or `owner cleared`. Steps after it and every reference to the step range SHALL be renumbered.
Only a line starting `Head review: ` SHALL count as done; a `Head review stopped` line SHALL NOT.

#### Scenario: The outcome values
- **WHEN** the head review is recorded
- **THEN** `<outcome>` is `clean` when it ended on a round with no critical or high finding, `capped` when
  the cap was reached and the author fixed every critical or high finding of the last round, none open and
  no reviewer fix, `fixed after cap` when the reviewer made the fix after the cap, and `owner cleared`
  when the reviewer's fix stopped on a stray write and the owner cleared the stop without keeping the fix

#### Scenario: Ready waits for the head review
- **WHEN** the ready gate holds on a draft PR whose body has no `Head review: ` line for its current head
- **THEN** the flow runs the head review before marking the PR ready

#### Scenario: A fix during the head review
- **WHEN** the head review commits a fix
- **THEN** the fix is pushed, the ready gate must hold again, and the recorded head is the head after the
  last fix

#### Scenario: Resume after the head review
- **WHEN** the flow is entered in a fresh context and the PR body's `Head review: ` line names the current
  head
- **THEN** once the ready gate holds again, the head review counts as done and the flow marks the PR ready
