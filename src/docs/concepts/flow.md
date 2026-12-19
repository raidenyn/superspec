---
id: flow
type: doc
---

# Flowchart

The six phases of a Superspec change and their owners. [Workflow](workflow.md) explains each phase; the delivered rule files in `openspec/schemas/superspec/` are authoritative. See also [layout](../reference/layout.md) and the [fork guide](../reference/fork.md).

## Legend

| Icon | Meaning |
|---|---|
| ⚡ | Superpowers skill or step |
| 📋 | OpenSpec artifact, skill or step |
| ⚡📋 | Hybrid; OpenSpec orchestrates |
| 🚢 | Superspec schema |

## Diagram

```mermaid
flowchart TD
    Start(["Idea or task"]) --> B["1 Brainstorm<br/>brainstorming<br/>feasibility and outcome<br/>review mode"]
    B --> A["2 Artifact creation<br/>proposal → design → specs → tasks<br/>plan"]
    A --> I["3 Implementation<br/>worktree + TDD + reviews<br/>apply.md"]
    I --> V["4 Validation<br/>verify<br/>verify.md"]
    V -- "FAIL: fix and verify" --> I
    V -- "iteration limit" --> S(["Stop and report"])
    V -- "PASS" --> F["5 Finalization<br/>merge back, receipt"]
    F --> Ar["6 Archival<br/>sync specs, archive the change"]
    Ar --> D["Draft PR · monitor · head review · ready"]
    D --> Done(["Merged or closed"])
```

In the normal flow, archival (phase 6) runs inside finalization before the pull request opens; the escape hatch can create a pull request before archival. A review stop (stray write, failed fix or `open after check`) stops the flow for the owner; a stopped head review keeps the pull request a draft.

## Phase summary

| # | Phase | Owner | Skills | Artifacts |
|---|---|---|---|---|
| 1 | Brainstorm | ⚡ | `superpowers:brainstorming` | `brainstorm.md` |
| 2 | Artifact creation | ⚡📋 | `openspec-continue-change` or `openspec-ff-change`, `superpowers:writing-plans` (detailed plans) | `proposal.md`, `design.md`, `specs/*/spec.md`, `tasks.md`, `plan.md` |
| 3 | Code implementation | ⚡ | `openspec-apply-change`, `using-git-worktrees`, `subagent-driven-development`, `test-driven-development`, `executing-plans` | code, tests, commits, `apply.md` |
| 4 | Spec validation | 📋 | `openspec-verify-change` | `verify.md` |
| 5 | Finalization | 🚢 | `openspec-continue-change` | `finalize.md`, pull request, optional `retrospective.md` |
| 6 | Archival | 📋 | `openspec-archive-change`, run by finalize | living specs, archived change |
