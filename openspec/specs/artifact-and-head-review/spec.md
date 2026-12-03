# artifact-and-head-review Specification

## Purpose
TBD - created by archiving change review-artifacts-and-head. Update Purpose after archive.

## Requirements

### Requirement: Planning artifacts are reviewed by a separate reviewer
The instructions of the `proposal`, `design`, `specs`, `tasks` and `plan` artifacts SHALL each tell the
agent, once the artifact is written, to have it reviewed by a separate reviewer by the review rule, and
SHALL each name the round cap, the reviewer's fix after the cap and the listing under "Decided without
you". The `brainstorm` instruction SHALL NOT add a review.

#### Scenario: Each planning step names the review
- **WHEN** `openspec instructions <artifact> --change <name>` is run for each of proposal, design,
  specs, tasks and plan in a repository using the schema
- **THEN** each output contains the review paragraph naming the round cap, the fix by the reviewer after
  the cap, and the listing under "Decided without you"

#### Scenario: Plan is reviewed before the hand-off
- **WHEN** the `plan` instruction is read
- **THEN** the review comes before the instruction to go on to apply or send `task-run`'s phase report

### Requirement: The head is reviewed before the pull request is marked ready
The `finalize` ship flow SHALL contain a step "Head review" after the draft is monitored until the ready
gate holds and before the step that marks the pull request ready. It SHALL review
`git diff origin/<base>...HEAD` after fetching the base, with the archived change folder, by the review
rule, asking whether the head implements the change correctly and completely and is ready to merge.

#### Scenario: The head review reads the remote base
- **WHEN** the head review starts
- **THEN** it fetches `origin/<base>` and reviews `git diff origin/<base>...HEAD`, not the local base branch

### Requirement: The head review is recorded and resumable
The head review SHALL commit each round's fixes, push once at its end and wait for the ready gate again,
then record `Head review: <rounds> rounds, reviewer <model>, <outcome>, head <sha>` in the orientation section
of the PR body, where `<model>` is the reviewer of the last completed round, written
`<session model> (fallback from <cell>)` when that round ran on the fallback (a fallback used only by the fix does not change it), and `<rounds>` counts completed rounds only. It SHALL be done when that line names the PR's current head, or the PR is merged, closed
or no longer a draft. `<outcome>` SHALL be `clean`, `capped` or `fixed after cap`. Steps after it and every reference to the step range SHALL be renumbered.

#### Scenario: The outcome values
- **WHEN** the head review is recorded
- **THEN** `<outcome>` is `clean` when it ended on a round with no critical or high finding, `capped` when
  the cap was reached and the author fixed every critical or high finding of the last round, none open and
  no reviewer fix, and `fixed after cap` when the reviewer made the fix after the cap

#### Scenario: Ready waits for the head review
- **WHEN** the ready gate holds on a draft PR whose body has no `Head review` line for its current head
- **THEN** the flow runs the head review before marking the PR ready

#### Scenario: A fix during the head review
- **WHEN** the head review commits a fix
- **THEN** the fix is pushed, the ready gate must hold again, and the recorded head is the head after the
  last fix

#### Scenario: Resume after the head review
- **WHEN** the flow is entered in a fresh context and the PR body's `Head review` line names the current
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
included, SHALL count as open. When one is open, the reviewer of the last completed round SHALL be
started once more, allowed to write, to fix it; the author SHALL check the fix once; the step SHALL then
go on and list each such finding and its fix under "Decided without you": in the change's
`brainstorm.md` for planning, from which finalize copies it into the pull request, and in the archived
`brainstorm.md` and the PR body for the head. The fix SHALL count as failed only when its command exits
non-zero or cannot start, and a failed fix SHALL get the same one retry, fallback to the session's own model, listing
and stop as a failed round.

#### Scenario: High finding open after the cap
- **WHEN** the cap is reached and a high finding is still open
- **THEN** the reviewer makes one fix, the author checks it once, the step goes on, and the finding and
  fix are listed under "Decided without you"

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
upstream, its "Executors" entry SHALL no longer call the executors' reviews the only ones, and the
schema's name, folder and `version: 6` SHALL stay unchanged.

#### Scenario: Fork section lists the reviews
- **WHEN** the schema README's "Fork" section is read
- **THEN** it has an entry for the reviews by a separate reviewer and the Executors entry does not say
  "the only ones"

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
critical or high finding. The rule SHALL be stated in each of the six "Separate review" paragraphs
(proposal, design, specs, tasks, plan and the head review) with the same text.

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

### Requirement: An unavailable reviewer is retried once, then replaced by the session's model
After a failed round the same reviewer SHALL be started once more for that round. When the retry also
fails, the rest of that review SHALL run on a separate child agent on the session's own model and
effort where the host exposes it (else without an effort flag), started by the session host's own recipe whatever the cell's
instance, with completed rounds still counted, and the switch SHALL be
listed under "Decided without you", with the paragraph's other listings, as
`Reviewer for <step>: <cell> failed (<reason>); used <session model>`, `<step>` being the artifact id
or `head`, `<session model>` the session's model id, and `<reason>` `exit <code>: <line>` (`<line>`, colour codes removed, the first output line starting with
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
