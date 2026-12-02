## Why

In an unattended run, a cheaper coding model implements from the saved planning artifacts in a fresh
session, so those artifacts must be complete and correct before the switch. Today nothing but the author
reads them. The final head is also marked ready with only the executors' own reviews. The UR RFC's
review gate (a separate reviewer, a round cap, then a reviewer fix) is the last part of its PR flow not
yet in v6's ship flow (task raidenyn/agentic-development-skills#40).

## What Changes

**Planning review**
- From: proposal, design, specs, tasks and plan are written and the next step starts.
- To: after each is written, a separate read-only reviewer reviews it for at most N rounds; a critical
  or high finding still open after N rounds is fixed once by the reviewer and checked once by the author,
  then listed under "Decided without you".
- Impact: non-breaking; repositories get it on their next `superspec-setup` update or migrate.

**Head review in the ship flow**
- From: step 8 monitors the draft until the ready gate holds; step 9 marks it ready.
- To: a new step 9 "Head review" reviews the whole head the same way before step 10 "Ready"; step 11 is
  monitor to merge. The PR body records the review for the current head.
- Impact: step numbers 9 and 10 become 10 and 11; references move with them.

**Reviewer and rounds**
- With a run mark (`<git dir>/agent-harness/conductor-run.json`), N and the reviewer model are its
  `reviewRounds` and `reviewModel`; without one, N is 5 and the reviewer is a child agent on the
  session's own model.

**Docs**
- `INTEGRATION.md` records the read-only restriction found on Claude Code and on OpenCode; the schema
  README's "Fork" list and the workflow docs describe the review.

## Capabilities

### New Capabilities
- `artifact-and-head-review`: the separate reviewer's review of each planning artifact and of the head
  before ready: where it runs, reviewer and round cap from the run mark or defaults, severity classes,
  the fix after the cap, the listing and the read-only restriction.

### Modified Capabilities
- None (the repository has no living specs yet).

## Impact

- `openspec/schemas/superspec/schema.yaml`: instructions of `proposal`, `design`, `specs`, `tasks`,
  `plan`, and `finalize` (new step 9, renumbering, step-range references). Name, folder and `version: 6`
  unchanged.
- `openspec/schemas/superspec/INTEGRATION.md`, `openspec/schemas/superspec/README.md`,
  `docs/workflow.md`, `docs/workflow-details.md`, `docs/workflow-mermaid.md`.
- No code, no new dependencies. Consumers: UR M2 task-run threads (the run mark from task #38, optional).
