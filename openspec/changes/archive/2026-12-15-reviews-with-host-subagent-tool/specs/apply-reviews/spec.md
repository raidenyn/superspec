## REMOVED Requirements

### Requirement: Apply reviews follow the Review rule's reviewer choice

**Reason**: the apply reviews now start with the session host's in-session subagent tool, not a CLI read-only recipe.

**Migration**: replaced by the ADDED requirement "Apply reviews start with the host's in-session subagent tool".

## MODIFIED Requirements

### Requirement: Failed apply reviews are retried, replaced and listed
An apply review whose round fails by the Review rule (the call fails, no verdict, cannot start, or killed
twice by the host's time limit) SHALL give no findings and SHALL be retried once on the same reviewer. After
a failed retry, the rest of that review (that task's reviews, or the whole-branch review and its
re-reviews) SHALL run on the session's own model and be listed as
`Reviewer for <step>: <cell> failed (<reason>); used <session model>`, `<step>` being `task <N>` (`task <N>-<M>`
for several tasks the executor reviews as one unit) or `whole-branch review`. A failed round and its retry SHALL count neither toward the Review rule's cap nor
toward the executor's fix-loop cap or breaker. The next task's review SHALL start from the chosen reviewer again. When the
session's own model fails a review and its retry, the apply phase SHALL stop and ask; this stop SHALL be
added to the executor's own stop conditions and SHALL NOT be ruled away by the executor.

#### Scenario: Task reviewer out of quota
- **WHEN** task 2's reviewer on the run mark's cell fails twice
- **THEN** task 2's reviews go on on the session's own model, "Decided without you" lists
  `Reviewer for task 2: <cell> failed (error: <line>); used <session model>`, and task 3's review
  starts on the cell

#### Scenario: Host cannot start any child
- **WHEN** the apply phase runs on 2b on a host whose in-session subagent tool cannot start a child, on
  the chosen model and on the session's own model
- **THEN** the apply phase stops and asks instead of reviewing itself

## ADDED Requirements

### Requirement: Apply reviews start with the host's in-session subagent tool
`openspec/schemas/superspec/rules/review.md` SHALL hold an "Apply reviews" section that covers every
review the apply phase's executor runs: under `superpowers:subagent-driven-development` (2a) each task
review, each scoped re-review of the task fix loop, the whole-branch review and every whole-branch
re-review; under `superpowers:executing-plans` (2b) the whole-branch review and its re-reviews. Each such
review SHALL run on the reviewer the Review rule chooses, reading the run mark from the git dir of the
session checkout recorded in apply's pre-flight step 0a (`git -C <Session checkout> rev-parse --git-dir`),
not from a worktree created in step 1, as a separate child started with the session host's in-session
subagent tool, with the apply worktree as its working directory. The reviewer SHALL be trusted: the tool
is used as it is even where it cannot pin a model id or restrict writes. A chosen reviewer the tool
cannot start SHALL fail the round with reason `cannot start`, and the retry and fallback follow. The executor's Model Selection, a host routing file or a
host's reviewer agent SHALL NOT choose the reviewer. Implementers SHALL keep the executor's Model
Selection. Under 2b the child SHALL replace the executor's self-review. When apply falls back to manual implementation without an
executor, the whole-branch review and its loop SHALL run as under 2b. Task reviews and their scoped
re-reviews SHALL keep the executor's fix loop, its round cap and its breaker; the Review rule's round cap,
its rule that the author fixes or records a rejection of each finding, and its outcome values SHALL NOT
apply to them. Only the whole-branch loop counts against the Review rule's cap.

#### Scenario: Task fix loop keeps the executor's cap
- **WHEN** the run mark holds `reviewRounds: 2` and task 4's review loop needs a third round
- **THEN** the executor's fix loop goes on under its own cap and breaker

#### Scenario: Task review on the run mark's cell
- **WHEN** the run mark names `claudeAgent/claude-opus-5-5#medium`, the owner named no reviewer, and 2a
  finishes task 3
- **THEN** task 3's review runs as a separate child of the session host's in-session subagent tool on
  that model at effort `medium` (the family alias `opus` where the tool takes only aliases), in the
  apply worktree, trusted

#### Scenario: Whole-branch review on the owner's model
- **WHEN** `brainstorm.md` lists `Reviewer: claude-fable-5-2 for all reviews (owner instruction: "<words>")` and 2a reaches its
  whole-branch review
- **THEN** the whole-branch review runs on the owner's model (the family alias `fable` where the host's
  tool takes only aliases), not on the model the executor's Model Selection would pick

#### Scenario: Run mark found from a new worktree
- **WHEN** apply step 1 created `.worktrees/<change-name>/` and the run mark lives in the session
  checkout's git dir
- **THEN** the apply reviews run on the run mark's cell, not on the session's own model

#### Scenario: 2b does not review itself
- **WHEN** the apply phase runs on 2b
- **THEN** its whole-branch review runs as a separate child started with the session host's in-session
  subagent tool, and no `Final review: self-review (no subagent tool)` line is written
