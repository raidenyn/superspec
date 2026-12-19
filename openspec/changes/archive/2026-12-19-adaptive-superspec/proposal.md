## Why

Schema v6 runs the same full workflow for every change: 2-3 alternatives and an approval prompt unless an accepted task file already approves, a full design, a micro-step plan and subagent execution. A routine change pays for work that prevents no mistake, while a design that rests on an untested assumption still reaches implementation. Verify runs no project check, so a failed or stale required check can pass. The schema also reads a conductor run mark and names specific hosts, which ties it to one harness. The Adaptive SuperSpec RFC (v0.4) sets the direction: least sufficient work per change, feasibility before commitment, project-owned checks, no harness assumptions.

## What Changes

**Brainstorm**
- From: always hand over to `superpowers:brainstorming` with 2-3 approaches and an approval prompt. An accepted RFC task file already counts as approval for what it settles.
- To: discover project guidance, test material assumptions, ask the owner only for a consequential choice, and record one outcome: `ready`, `awaiting-owner`, `research` or `blocked`. An obvious permitted approach proceeds without a prompt. A change input that the decision policy trusts as owner approval keeps authorizing the scope it settles. Apply and resume recheck the outcome.
- Reason: RFC §3. Impact: changes every brainstorm; the `brainstorm.md` template changes.

**Project guidance and verification evidence**
- From: only the decision policy is consulted; a ticked box completes a task; verify runs no project check.
- To: brainstorm identifies the constraints for intended behavior and planned files. Planning review checks feasibility and constraints. A task completes on its acceptance criteria and the applicable project checks. A required check that failed, is missing or is stale makes verify FAIL. When a required check cannot be run because a prerequisite is unavailable, verify is FAIL with that prerequisite recorded, the work is kept, and the flow stops and waits: no fix is attempted, no new receipt iteration is written, and a resumed session rechecks the prerequisite before anything else. Advisory findings stay with the agents.
- Shipping keeps its sequence and gains two rules. The ready gate also needs every check the repository documents as required, including one outside branch protection, to hold for the current pull request head; after the head moves, an earlier result does not count. A failed check that is not required is recorded in the pull request listing for agents and readers and is not raised to the owner as a warning.
- Reason: RFC §5. Impact: verify and the ready gate can fail where they passed before.

**Four recorded decisions**
- From: one recorded choice, the review mode, set by five size criteria with `per-artifact` whenever one fails. The owner can override the mode in either direction.
- To: design depth, planning depth, execution and planning review are decided independently and recorded in `brainstorm.md`. Defaults are inline design, tasks-only planning, direct execution and `batch` review; each escalates on evidence. The owner override of the review mode stays. The review guard rechecks before apply.
- Reason: RFC §4. Impact: **BREAKING** for the review mode criteria. Tasks-only planning, and with it direct execution from `tasks.md`, is opt-in through `openspec/decision-policy.md`; without the opt-in, planning stays detailed.

**Execution**
- From: always subagents where the host has them.
- To: the delegation test applies to every change, with or without the opt-in. Delegation with `superpowers:subagent-driven-development` needs a detailed plan and a split that passes the test. A detailed plan that fails the test runs in the session with `superpowers:executing-plans`, which stays available. A tasks-only plan, possible only under the opt-in, runs directly from `tasks.md` with TDD and the whole-branch review.
- Reason: RFC §4. Impact: changes without the opt-in stop using subagents when the split fails the test. The `apply.md` receipt gains the executor value `direct`.

**Harness neutrality**
- From: the reviewer is the owner's instruction, then the conductor run mark's cell, then the session's model; the cap comes from the run mark only, else 5. Sources name `task-run`, the task thread, Claude Code, Cursor and OpenCode.
- To: no source names a harness or host. The run mark is no longer read. The reviewer is the owner's instruction, else an independent reviewer on the session's model. The cap becomes the owner's instruction, else 5.
- Reason: RFC §2, owner decision of 2026-12-18. Impact: **BREAKING** for conductor runs, which must pass the reviewer and cap as an owner instruction.

Visible to the owner: auto-merge is no longer armed when a check the repository documents as required is not enforced by the base branch; the pull request is marked ready and the owner merges.

Unchanged: the artifact graph and `version: 6` (the manifest's descriptions of `plan` and the workflow are reworded), the receipt files and the checked-tree semantics (`apply.md` gains the executor value `direct`; `verify.md` gains a sixth check and the `Missing prerequisite:` and `revision pending:` lines; a ticked task carries `(evidence: <check or test> at <short commit>)`, which verify requires), the checked tree, review stops and their clearing, the head review, the order of the ship flow, the child role markers and the `change.apply.completed` lifecycle action.

## Capabilities

### New Capabilities
- `brainstorm-feasibility`: the brainstorm procedure, the owner decision boundary, the four outcomes and their recheck at apply and resume.
- `project-guidance`: discovery of applicable project constraints, carrying them through planning, and the conditions for task, change and finalization progress.
- `adaptive-work-decisions`: the design, planning and execution decisions, their defaults, escalation evidence and records, the delegation test and the opt-in.
- `harness-neutrality`: no harness or host reference in the sources and no executable in the installed folder.

### Modified Capabilities
- `review-mode-selection`: `batch` becomes the default, the escalation test replaces the five criteria, and the guard rechecks before apply.
- `artifact-and-head-review`: the reviewer and cap no longer come from a run mark or host mapping; the planning review question adds feasibility and constraints; the ready gate adds project-required evidence for the current head; a failed non-required check is recorded, not raised to the owner.
- `apply-reviews`: reviews start an independent reviewer without naming a host tool; the direct executor runs the whole-branch review.
- `verify-receipt`: verify records project check evidence for the checked tree and fails on a required check that failed, is missing or is stale; an unavailable prerequisite is recorded and does not consume an iteration.
- `shared-schema-rules`: the step stub scenarios that assume `writing-plans` at every plan, two executors and the `per-artifact` fallback wording; the docs requirement gains the new rule files; the apply-completed re-entry requirement gains the exception that a same-iteration FAIL for an unavailable prerequisite waits and does not go through fix and a new receipt; once the prerequisite is available, verify runs again on the existing receipt first, and ordinary convergence follows only if that run shows an actionable failure.

## Impact

- Acceptance: A1–A16 of the RFC become scenarios in the delta specs, with static tests in a new `tests/adaptive.test.ts` that the delivered instructions carry each rule. Agent-run pilots and cost measurement are not part of this change.
- `src/workflow.yaml`: descriptions only; graph and version unchanged.
- Sources under `src/steps/`, `src/review/`, `src/verification/`, `src/shipping/`, `src/entrypoints/` and `src/docs/`; generated `openspec/schemas/superspec/` and `docs/`; the root README.
- Deleted: `src/review/references/claude-code.md` and `opencode.md`.
- Tests: `tests/review.test.ts`, `tests/routing.test.ts`, `tests/planning.test.ts`, `tests/verification.test.ts`, `tests/shipping.test.ts`, `tests/docs.test.ts` and fixtures.
- Outside this repository, as follow-ups: `task-run` and `project-conductor` must pass the reviewer and cap as an owner instruction; `superspec-setup` keeps installing its reminder on the harness side.
- Consumers pick the change up through a schema update; a task should not be resumed across the update.
