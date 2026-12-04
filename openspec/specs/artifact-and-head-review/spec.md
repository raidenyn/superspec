# artifact-and-head-review Specification

## Purpose
TBD - created by archiving change review-artifacts-and-head. Update Purpose after archive.

## Requirements

### Requirement: Planning artifacts are reviewed by a separate reviewer
The `proposal`, `design`, `specs`, `tasks` and `plan` artifacts SHALL be reviewed by a separate reviewer
by the Review rule of `openspec/schemas/superspec/rules/review.md`, according to the change's review
mode: in `per-artifact` mode each in its own step once written, in `batch` mode together in the `plan`
step. Each of these steps' instructions SHALL carry the review stub naming that file and the step's role.
The Review rule SHALL name the round cap, the reviewer's fix after the cap and the listing under "Decided
without you". The `brainstorm` instruction SHALL NOT add a review; deciding the review mode is not a
review.

#### Scenario: Each planning step names the review
- **WHEN** `openspec instructions <artifact> --change <name>` is run for each of proposal, design,
  specs, tasks and plan in a repository using the schema
- **THEN** each output names `openspec/schemas/superspec/rules/review.md` and its role in the review, and
  that file contains the Review rule naming the round cap, the fix by the reviewer after the cap, and the
  listing under "Decided without you"

#### Scenario: Plan is reviewed before the hand-off
- **WHEN** the `plan` instruction is read
- **THEN** its review stub, for either mode, comes before the instruction to go on to apply or send
  `task-run`'s phase report

### Requirement: The head is reviewed before the pull request is marked ready
The `finalize` ship flow SHALL contain a step "Head review" after the draft is monitored until the ready
gate holds and before the step that marks the pull request ready, in every review mode. It SHALL review
`git diff origin/<base>...HEAD` after fetching the base, with the archived change folder, by the Review
rule of `openspec/schemas/superspec/rules/review.md`, asking whether the head implements the change
correctly and completely and is ready to merge.

#### Scenario: The head review reads the remote base
- **WHEN** the head review starts
- **THEN** it fetches `origin/<base>` and reviews `git diff origin/<base>...HEAD`, not the local base branch

#### Scenario: Head review in batch mode
- **WHEN** a change reviewed in `batch` mode reaches finalize
- **THEN** the head review runs as for any other change

### Requirement: The head review is recorded and resumable
The head review SHALL commit each round's fixes, push once at its end and wait for the ready gate again,
then record `Head review: <rounds> rounds, reviewer <model>, <outcome>, head <sha>` in the orientation section
of the PR body, where `<model>` is the reviewer of the last completed round, written
`<session model> (fallback from <cell>)` when that round ran on the fallback (a fallback used only by the fix does not change it), and `<rounds>` counts completed rounds only. It SHALL be done when that line names the PR's current head, or the PR is merged, closed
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

#### Scenario: Head review fell back
- **WHEN** the head review's reviewer on `opencode/openai/gpt-6.2-sol#medium` failed twice and the
  session's model finished the review
- **THEN** the line reads `reviewer <session model> (fallback from opencode/openai/gpt-6.2-sol#medium)`

### Requirement: Reviewer and round cap come from the run mark or defaults
The review rule SHALL read `<git dir>/agent-harness/conductor-run.json`, with `<git dir>` from
`git rev-parse --git-dir`, only to read it. When it exists, the reviewer SHALL run on its `reviewModel`
cell, split at the first `/` and the last `#` into provider instance, model id and effort, and the cap
SHALL be its `reviewRounds`, except as "An unavailable reviewer is retried once, then replaced by the
session's model" says. When it does not exist, the reviewer SHALL be a separate child agent on the
session's own model and the cap SHALL be 5. A missing or invalid field, or a cell without three non-empty
parts, SHALL fall back to its default and be listed under "Decided without you". How each host starts
that child, read-only for rounds and writable for the fix, SHALL be read from the fork's
`INTEGRATION.md`, and it SHALL leave no file in the worktree.

#### Scenario: Run mark with two rounds
- **WHEN** the run mark holds `reviewRounds: 2` and a `reviewModel` cell
- **THEN** the agent runs at most 2 review rounds with a reviewer on that cell's model

#### Scenario: No run mark
- **WHEN** no run mark exists
- **THEN** the agent runs at most 5 review rounds with a separate child agent on the session's own model

#### Scenario: Partial run mark
- **WHEN** the run mark exists but `reviewRounds` is missing or not a number
- **THEN** the cap is 5 and the fallback is listed under "Decided without you"

### Requirement: Rounds end on no open critical or high finding
In each round the reviewer SHALL return findings classed critical, high or low (Superpowers' code
reviewer's Critical, Important and Minor), and the author SHALL fix the findings it accepts or record why
it rejects a critical or high one; the next round SHALL judge the fixes and rejections. The review SHALL
end after a round with no critical or high finding, or when the cap is reached.

#### Scenario: Clean round ends the review
- **WHEN** a round returns only low findings
- **THEN** the review ends and the step goes on

#### Scenario: Rejected finding
- **WHEN** the author rejects a critical finding with a reason
- **THEN** the next round judges it, and the review does not end on the round that raised it

### Requirement: The reviewer fixes once after the cap
After the last round, every critical or high finding of that round the author did not fix, rejected ones
included, SHALL count as open. When one is open, the reviewer of the last completed round SHALL be started once more, allowed to
write, to fix it, by the host's writable recipe, and its fix SHALL be checked for stray writes. When the
check finds none, the author SHALL check the fix once; the step SHALL then go on and list each such
finding and its fix under "Decided without you": in the change's `brainstorm.md` for planning, from which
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
  checks it once, the step goes on, and the finding and fix are listed under "Decided without you"

#### Scenario: Stray write after the cap
- **WHEN** the reviewer's fix after the cap changes a file its prompt did not allow
- **THEN** the step does not go on and the stop is recorded for the owner

#### Scenario: Fix run fails
- **WHEN** the writable fix on the run mark's model exits non-zero twice
- **THEN** the fix runs on a child on the session's own model, and the switch is listed

### Requirement: Review rounds run read-only where the host allows
Review rounds SHALL run the reviewer with the host's read-only restriction for a child agent where the
host offers one, and otherwise trust it. The fork's `INTEGRATION.md` SHALL record, for Claude Code and
OpenCode, which restriction was found by trial, or "none, trusted", and SHALL say how a failed round
shows on that host (exit status and where the error is printed, by trial or "cannot confirm"), that
only the reviewer command's exit status and the `Verdict:` line, read from the full output, decide
whether a round ran, and that a child that cannot start on the model is a failed round while an effort
that cannot be confirmed is passed as the host's effort setting and the run goes on without asking.

#### Scenario: Restriction recorded per host
- **WHEN** `openspec/schemas/superspec/INTEGRATION.md` is read
- **THEN** it has a "Reviewer restriction" section naming, for Claude Code and OpenCode, the restriction
  found or "none, trusted", and how to start a read-only and a writable child on a given model

#### Scenario: Failed round documented
- **WHEN** the "Reviewer restriction" section is read
- **THEN** it says, per host, the exit status and the stream (stdout or stderr) of a provider error, as
  found by trial or "cannot confirm", and that findings extracted from the output never make a failed
  round clean

### Requirement: The fork lists the reviews as a difference from upstream
The schema README's "Fork" section SHALL list the planning and head reviews as a difference from
upstream, including the review mode (batched or per-artifact review of planning artifacts) and that the
rule lives in `rules/review.md`; its "Executors" entry SHALL no longer call the executors' reviews the
only ones, and the schema's name, folder and `version: 6` SHALL stay unchanged.

#### Scenario: Fork section lists the reviews
- **WHEN** the schema README's "Fork" section is read
- **THEN** it has an entry for the reviews by a separate reviewer that names the review mode, and the
  Executors entry does not say "the only ones"

### Requirement: A round without a verdict has failed
In each round the reviewer SHALL be asked to end its answer with the line
`Verdict: <n> critical, <n> high, <n> low` as plain text with the numbers filled in; the check
removes Markdown emphasis, backticks and colour codes from the line, and reads stdout and stderr together. A round SHALL count as failed
when the reviewer's command exits non-zero, when its last non-empty output line is not such a verdict,
or when the host cannot start a child agent on
the reviewer's instance, model and effort. A command killed by the calling tool's own timeout SHALL
NOT count as failed; it SHALL be rerun once with the host's longest timeout set explicitly, that
rerun SHALL be the round's retry, and if it is killed too the round has failed. A reviewer started without a command has no exit status and
only the verdict decides. A failed round SHALL give no findings, even if its output
contains some, SHALL NOT count toward the round cap or the head review's `<rounds>`, and SHALL NOT end the review as a round with no
critical or high finding. The rule SHALL be stated once, in the Review rule of
`openspec/schemas/superspec/rules/review.md`, which every planning review (per artifact, batched or
catch-up) and the head review (finalize step 9) follow; `schema.yaml` SHALL NOT repeat it.

#### Scenario: Provider error in the output
- **WHEN** the reviewer's command exits non-zero and prints `Error: ChatGPT usage limit reached`
- **THEN** the round has failed, its output is not read as findings and the round count does not grow

#### Scenario: Exit status zero but no verdict
- **WHEN** the reviewer's command exits 0 and its last non-empty output line is not a filled-in
  `Verdict:` line
- **THEN** the round has failed

#### Scenario: Extracted findings are empty
- **WHEN** a wrapper extracts no findings from a round whose command exited non-zero
- **THEN** the round is not taken as clean and the review does not end on it

#### Scenario: One statement of the rule
- **WHEN** the instructions of proposal, design, specs, tasks, plan, apply and the `apply:` block are
  searched for `Verdict: <n> critical, <n> high, <n> low`
- **THEN** none contains it, and `rules/review.md` does

### Requirement: An unavailable reviewer is retried once, then replaced by the session's model
After a failed round the same reviewer SHALL be started once more for that round. When the retry also
fails, the rest of that review SHALL run on a separate child agent on the session's own model and
effort where the host exposes it (else without an effort flag), started by the session host's own recipe whatever the cell's
instance, with completed rounds still counted, and the switch SHALL be
listed under "Decided without you", with the review's other listings, as
`Reviewer for <step>: <cell> failed (<reason>); used <session model>`, `<step>` being the artifact id,
`batched review` for the batched review, `catch-up review` for a catch-up review, or `head`, `<session model>` the session's model id, and `<reason>` `exit <code>: <line>` (`<line>`, colour codes removed, the first output line starting with
`Error`, else the first non-empty stdout line, else the first non-empty line), `timeout`,
`no verdict` or `cannot start`. Each review
SHALL start from the run mark's cell again. When a reviewer already on the session's own model (by
default, by the fallback, or because the cell names it) fails a round and that round's retry, the review SHALL stop and ask in the task thread (or, outside a conductor run, the session).

#### Scenario: Run mark's model out of quota
- **WHEN** a run mark names `opencode/openai/gpt-6.2-sol#medium` and both the round and its retry fail
- **THEN** the remaining rounds of that review run on a child on the session's own model, and
  "Decided without you" lists the cell, the reason line and the session model

#### Scenario: Next step tries the mark again
- **WHEN** the proposal review fell back and the design review starts
- **THEN** the design review's first round runs on the run mark's cell

#### Scenario: Retry succeeds
- **WHEN** a round fails and its retry returns a `Verdict:` line
- **THEN** the review goes on with the same reviewer and nothing is listed

#### Scenario: No run mark and the session's model fails
- **WHEN** there is no run mark and the round and its retry on the session's own model both fail
- **THEN** the review stops and asks in the task thread or the session

#### Scenario: Batched review fell back
- **WHEN** the batched review's reviewer on the run mark's cell fails a round and its retry
- **THEN** "Decided without you" lists `Reviewer for batched review: <cell> failed (<reason>); used <session model>`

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
- **WHEN** the fixer's first attempt changes a file the prompt did not allow and exits non-zero
- **THEN** the comparison after that attempt reports the stray write, the fix is not retried and the step does not go on

#### Scenario: Fix fails for good
- **WHEN** the fix, its retry and both attempts on the session's own model fail and no comparison finds a stray write
- **THEN** the step stops with `fix failed (<reason>)` in place of `stray write <files>` and waits for the owner's `, cleared`

#### Scenario: Fixer commits
- **WHEN** the fixer runs `git commit`, leaving `git status` clean
- **THEN** HEAD has moved, the check reports a stray write and the step does not go on

#### Scenario: Shared text
- **WHEN** `openspec/schemas/superspec/rules/review.md` and finalize step 9 are read
- **THEN** the Review rule holds the record-and-compare text once, the planning reviews take their slots
  from its Planning inputs section, and finalize step 9 gives only the head's slots: the question asked,
  the inputs, the allowed files, the stop's record and its side effects, and where the listing goes

#### Scenario: Batched fix edits a file outside the review
- **WHEN** the fix after the cap of a batched review changes a file of the change that is not a planning
  file under review and not `brainstorm.md`
- **THEN** the check reports it as a stray write and the step does not go on

### Requirement: A planning stop is recorded and cleared by the owner
When a planning fix stops on a stray write, the author SHALL write
`Stopped: stray write <files> by the fix of <finding> in <artifact>` under "Decided without you" in
`brainstorm.md`, report it to the owner in the task thread, and end the turn. `<artifact>` SHALL be the
artifact under review, or, for a batched or catch-up review, `batched review of <files>` or
`catch-up review of <files>` with the planning files the finding names, else the files the fixer reported
changing. The owner clears it by appending `, cleared` after dealing with the stray writes. The stop check,
stated once in `openspec/schemas/superspec/rules/stop-check.md` and named by a stub right after the question
boundary stub of every step after brainstorm, SHALL handle the line before anything else, the Review guard
included (a stop made in the session and cleared mid-step: at that point): without `, cleared`, report it
and stop; with `, cleared`, check the fix once, replace the line with the finding, the fix, the stray files
and the owner's call (without the fix if the owner reverted it), and go on. The stop check reads the
change's `brainstorm.md`, or the archived one once archived. The Planning inputs section of
`rules/review.md` SHALL say the same for a stop cleared within the same session.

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
