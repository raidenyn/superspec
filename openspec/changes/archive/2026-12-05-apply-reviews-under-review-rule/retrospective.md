# Retrospective: apply-reviews-under-review-rule

## Wins

- The host-mapping trial found a real gap before the rule text was written: OpenCode checks `#<effort>` as a
  model variant (`Variant unavailable for opencode/big-pickle: low`), so "pass the effort as `#<effort>`"
  would have failed every such cell. Task 1.2 added the rerun without the variant.
- The trial showed the issue's failing case can work: `claude -p` started from inside OpenCode (agent
  `probe-cross`) returned the verdict, while OpenCode itself cannot start `claudeAgent/claude-opus-5-5`.
- Reviews caught defects that would have shipped. Examples: Fable round 1 found that the owner's one-off
  "Review with Fable" line would have bound every later review. The tasks review found that a worktree created
  in apply has its own git dir and misses the run mark. The final review found that 2a on Cursor would stop
  at every task review.

## Misses

- Planning took many review rounds (proposal 5, design 5, specs 2, tasks 2, plan 2, then Fable 3). Several
  findings were the same fact restated in another artifact (record format, routing order), so one edit had
  to be repeated across proposal, design, specs and plan.
- A plan check command lost its escaped backticks when moved into a fenced block; caught by running it.
- One controller edit script aborted on a stray placeholder pair, after a review had already been started on
  the unchanged file; that review was stopped and rerun.

## Plan deviations

- Task 1.2: the variant rerun was added to proposal, design, the `artifact-and-head-review` spec, tasks and
  plan after the trial (listed in `brainstorm.md`).
- Final review: the apply exception for a host without a CLI recipe, and routing a two-part owner value like a
  cell, changed the `apply-reviews` and `artifact-and-head-review` specs and the design after apply.

## Skill/workflow compliance

- This change's own apply ran under the pre-change schema, as the plan said: Superpowers chose the task reviewer
  models, and the whole-branch review had one fix wave and one re-review.
- The trial ran in the controller before the executor, as planned; the SDD workspace was removed after its
  rulings were copied into `brainstorm.md`.

## Surprises

- `opencode models` does not list variants; the only way to learn a model's variants is to run it.
- Superpowers' `sdd-workspace` keeps reports inside the worktree because subagents cannot write under `.git/`;
  the design first put the fix summary under the git dir.

## Promote candidates

- Planning and head reviews on a host without a CLI recipe (e.g. Cursor) still stop at `cannot start`; the
  apply exception could be extended to every review.
- A per-review variant cache (try `#<effort>` once, remember the result) if the rerun listing gets noisy.
