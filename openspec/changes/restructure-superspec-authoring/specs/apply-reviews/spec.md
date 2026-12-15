## MODIFIED Requirements

### Requirement: Apply reviews follow the Review rule's reviewer choice
The delivered apply procedure SHALL cover every
review the apply phase's executor runs: under `superpowers:subagent-driven-development` (2a) each task
review, each scoped re-review of the task fix loop, the whole-branch review and every whole-branch
re-review; under `superpowers:executing-plans` (2b) the whole-branch review and its re-reviews. Each such
review SHALL run on the reviewer the Review rule chooses, reading the run mark from the git dir of the
session checkout recorded in apply's pre-flight (`git -C <Session checkout> rev-parse --git-dir`),
not from a worktree created during apply, as a separate child started by the CLI read-only
recipe of the delivered host reference with the apply worktree as its working directory and the host's longest
timeout, never by the in-session subagent tool, except that when the delivered host reference has no CLI recipe for
the session host, a reviewer on the session's own model (the chosen reviewer when it is that model, and
the fallback) SHALL be started with the host's in-session subagent tool on that model, trusted, and
listed once per change under "Decided without you" as
`Reviewer for apply: <host> has no CLI recipe; used its subagent tool on <session model>`; a chosen
reviewer on another model SHALL still go by its instance's CLI when installed, else its round fails with
`cannot start`. The executor's Model Selection, a host routing file or a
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
- **THEN** task 3's review runs as `claude -p` on `claude-opus-5-5` at effort `medium`, read-only, in the
  apply worktree

#### Scenario: Whole-branch review on the owner's model
- **WHEN** `brainstorm.md` lists `Reviewer: claude-fable-5-2 for all reviews (owner instruction: "<words>")` and 2a reaches its
  whole-branch review
- **THEN** the whole-branch review runs on `claude-fable-5-2`, not on the model the executor's Model
  Selection would pick

#### Scenario: Run mark found from a new worktree
- **WHEN** apply created `.worktrees/<change-name>/` and the run mark lives in the session
  checkout's git dir
- **THEN** the apply reviews run on the run mark's cell, not on the session's own model

#### Scenario: 2b does not review itself
- **WHEN** the apply phase runs on 2b with a CLI recipe for the selected reviewer
- **THEN** its whole-branch review runs on a separate child started by the host's CLI recipe, and no
  `Final review: self-review (no subagent tool)` line is written

#### Scenario: Host without a CLI recipe
- **WHEN** the apply phase runs in a Cursor session, the owner named no reviewer and there is no run mark
- **THEN** each apply review runs on the session's own model through Cursor's in-session subagent tool,
  trusted, and `Reviewer for apply: Cursor has no CLI recipe; used its subagent tool on <session model>`
  is listed once under "Decided without you"
