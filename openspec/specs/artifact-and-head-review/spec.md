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
of the PR body. It SHALL be done when that line names the PR's current head, or the PR is merged, closed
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

### Requirement: Reviewer and round cap come from the run mark or defaults
The review rule SHALL read `<git dir>/agent-harness/conductor-run.json`, with `<git dir>` from
`git rev-parse --git-dir`, only to read it. When it exists, the reviewer SHALL run on its `reviewModel`
cell, split at the first `/` and the last `#` into provider instance, model id and effort, and the cap
SHALL be its `reviewRounds`. When it does not exist, the reviewer SHALL be a separate child agent on the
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
included, SHALL count as open. When one is open, the reviewer SHALL be started once more, allowed to
write, to fix it; the author SHALL check the fix once; the step SHALL then go on and list each such
finding and its fix under "Decided without you": in the change's `brainstorm.md` for planning, from which
finalize copies it into the pull request, and in the archived `brainstorm.md` and the PR body for the head.

#### Scenario: High finding open after the cap
- **WHEN** the cap is reached and a high finding is still open
- **THEN** the reviewer makes one fix, the author checks it once, the step goes on, and the finding and
  fix are listed under "Decided without you"

### Requirement: Review rounds run read-only where the host allows
Review rounds SHALL run the reviewer with the host's read-only restriction for a child agent where the
host offers one, and otherwise trust it. The fork's `INTEGRATION.md` SHALL record, for Claude Code and
OpenCode, which restriction was found by trial, or "none, trusted".

#### Scenario: Restriction recorded per host
- **WHEN** `openspec/schemas/superspec/INTEGRATION.md` is read
- **THEN** it has a "Reviewer restriction" section naming, for Claude Code and OpenCode, the restriction
  found or "none, trusted", and how to start a read-only and a writable child on a given model

### Requirement: The fork lists the reviews as a difference from upstream
The schema README's "Fork" section SHALL list the planning and head reviews as a difference from
upstream, its "Executors" entry SHALL no longer call the executors' reviews the only ones, and the
schema's name, folder and `version: 6` SHALL stay unchanged.

#### Scenario: Fork section lists the reviews
- **WHEN** the schema README's "Fork" section is read
- **THEN** it has an entry for the reviews by a separate reviewer and the Executors entry does not say
  "the only ones"
