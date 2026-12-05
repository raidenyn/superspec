# Superspec Workflow

A Superspec change moves through six phases. OpenSpec governs the artifacts and lifecycle; Superpowers supplies the execution discipline for brainstorming, planning, implementation and review.

This page is the quick mental model. See [workflow details](workflow-details.md) for each step and the [flowchart](workflow-mermaid.md) for the picture. The rules are in [`schema.yaml`](../openspec/schemas/superspec/schema.yaml) and the rule files in [`rules/`](../openspec/schemas/superspec/rules/); where a page differs from the schema or its rule files, they win.

## At a Glance

| Phase | # | Step | Brief why | Owner |
|---|---:|---|---|---|
| **1. Brainstorm** | 1 | `brainstorm` | Avoid building the wrong thing. | Superpowers |
| **2. Artifact Creation** | 2 | `proposal` | Define the change boundary. | OpenSpec |
| | 3 | `design` | Explain the chosen solution. | Hybrid |
| | 4 | `specs` | Create the testable contract. | OpenSpec |
| | 5 | `tasks` | Scope the work. | OpenSpec |
| | 6 | `plan` | Make the work executable. | Superpowers |
| **3. Code Implementation** | 7 | `apply` | Change the system. | Superpowers |
| **4. Spec Validation** | 8 | `verify` | Prove it matches intent. | OpenSpec |
| **5. Finalization** | 9 | `finalize` | Ship the change to a merged pull request. | Schema |
| **6. Archival** | 10 | archive (run by `finalize`) | Sync deltas and freeze the change. | OpenSpec |

## Phase Summary

### 1. Brainstorm

Superpowers brainstorming clarifies the idea, constraints, alternatives and trade-offs with you before OpenSpec artifacts turn the change into a contract. This is where your questions belong. A task file from an accepted feature RFC counts as the design approval. At its end the agent decides, by fixed criteria unless the owner names a mode, whether the planning artifacts are reviewed one by one or once together at `plan`, and records it in `brainstorm.md`.

Primary output: `brainstorm.md`.

### 2. Artifact Creation

OpenSpec turns the brainstorm into governed artifacts, then Superpowers planning turns the coarse checklist into micro-steps. Planning artifacts are reviewed by the review mode: one by one, or once together at `plan`. In batch mode set by the criteria, `tasks` checks them again; if one fails or is unsure, the change switches to per-artifact and the planning artifacts written so far get one catch-up review together.

Reviews run for a capped number of rounds, and the reviewer may then fix a serious finding itself. If that fix changes something it was not allowed to (a stray write: another file, or a commit), the flow stops for you; this applies to the planning reviews and the head review. Once the cap is reached with a serious finding, any fix made after it then gets one more read-only round, the check round, and nothing is fixed after it. A critical or high finding it leaves open stops the flow for you too; you deal with it, append `, cleared` to the stop entry (in `brainstorm.md`, or the `Head review stopped` line in the pull request body), and ask the agent to go on; at the head review the pull request stays a draft until then. Clearing a stray-write or `fix failed` stop runs the check round too, which may stop again.

Primary outputs: `proposal.md`, `design.md`, `specs/*/spec.md`, `tasks.md`, `plan.md`.

### 3. Code Implementation

The Superpowers execution loop runs in an isolated worktree: subagent-driven development with test-driven development and code review. A receipt records that implementation ran.

Primary outputs: code, tests, commits, ticked `tasks.md`, `apply.md`.

### 4. Spec Validation

OpenSpec verification checks the implementation against specs, design and tasks. A failure goes back to implementation, up to an iteration limit.

Primary output: `verify.md`.

### 5. Finalization

The ship flow merges the work back into the feature branch, writes the receipt, archives the change, and opens a draft pull request. It fixes failing checks, conflicts and comments from people with write access, then has a separate reviewer review the head, records that in the pull request body, marks the pull request ready, requests review, arms auto-merge and watches until the pull request is merged or closed.

Primary outputs: `finalize.md`, the pull request, optional `retrospective.md`.

### 6. Archival

The change's delta specs are synced into the living `openspec/specs/` tree and the change moves to the archive. The ship flow does this before it opens the pull request, so the merge lands code, specs and history together.

Primary outputs: updated living specs and an archived change directory.

## Questions after brainstorm

The repository's decision policy, `openspec/decision-policy.md`, says what the agent decides, what it lists in the pull request under "Decided without you", and when it asks.

## See Also

- [Workflow details](workflow-details.md)
- [Flowchart](workflow-mermaid.md)
- [README](../README.md) — install and quick start
