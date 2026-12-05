# Superspec Phases — Visual Flowchart

The six phases of a Superspec change, with the owner of each. [Workflow details](workflow-details.md) explains the steps; the rules are in [`schema.yaml`](../openspec/schemas/superspec/schema.yaml) and the rule files in [`rules/`](../openspec/schemas/superspec/rules/).

## Legend

| Icon | Meaning |
|---|---|
| ⚡ | **Superpowers** skill or step (`obra/superpowers`) |
| 📋 | **OpenSpec** artifact, skill or step (`Fission-AI/OpenSpec`) |
| ⚡📋 | **Hybrid**: both contribute, OpenSpec orchestrates |
| 🚢 | Owned by the Superspec schema |

## Flowchart

```mermaid
flowchart TD
    classDef sp       fill:#fef3c7,stroke:#f59e0b,stroke-width:2px,color:#92400e
    classDef os       fill:#dbeafe,stroke:#3b82f6,stroke-width:2px,color:#1e3a8a
    classDef hybrid   fill:#ede9fe,stroke:#8b5cf6,stroke-width:2px,color:#5b21b6
    classDef ship     fill:#fce7f3,stroke:#db2777,stroke-width:2px,color:#831843
    classDef terminal fill:#dcfce7,stroke:#16a34a,stroke-width:2px,color:#14532d

    Start(["💡 Idea or task"]):::terminal --> B

    B["⚡ <b>1 · Brainstorm</b><br/>superpowers:brainstorming<br/>your questions happen here<br/>decides review mode<br/>→ brainstorm.md"]:::sp

    B --> A["⚡📋 <b>2 · Artifact creation</b><br/>proposal → design → specs → tasks<br/>→ plan (superpowers:writing-plans)"]:::hybrid

    A --> I["⚡ <b>3 · Implementation</b><br/>isolated worktree<br/>subagent-driven development + TDD + review<br/>→ apply.md"]:::sp

    I --> V["📋 <b>4 · Validation</b><br/>openspec-verify-change<br/>→ verify.md"]:::os

    V -- "FAIL: fix and verify again" --> I
    V -- "iteration limit" --> Stop(["⛔ Stop and report"])
    V -- "PASS" --> F1

    F1["🚢 <b>5 · Finalization</b><br/>merge back → finalize.md"]:::ship
    F1 --> Ar["📋 <b>6 · Archival</b><br/>openspec-archive-change<br/>sync specs, archive the change"]:::os
    Ar --> D["🚢 Draft pull request<br/>fix checks, conflicts, comments"]:::ship
    D -- "green, answered, head reviewed" --> R["🚢 Ready · review requested<br/>auto-merge armed"]:::ship
    R --> Done(["✅ Merged"]):::terminal
```

Archival runs inside finalization, before the pull request opens. The flow also ends if the pull request is closed, and it stops and reports when a step fails.

After the round cap the reviewer may fix a serious finding itself. A stray write by that fix (another file, or a commit), in planning or in the head review, stops for the owner. Once the cap is reached with a serious finding, any fix made after it gets one more read-only round, the check round; a serious finding it leaves open stops for the owner too (in the head review the pull request stays a draft), and the owner appends `, cleared` to the stop entry to go on. Clearing a stray-write or `fix failed` stop runs the check round, which may stop again.

## Phase summary

| # | Phase | Owner | Skills | Artifacts |
|---|---|---|---|---|
| 1 | Brainstorm | ⚡ | `superpowers:brainstorming` | `brainstorm.md` |
| 2 | Artifact Creation | ⚡📋 | `openspec-continue-change` or `openspec-ff-change` · `superpowers:writing-plans` | `proposal.md` · `design.md` · `specs/*/spec.md` · `tasks.md` · `plan.md` |
| 3 | Code Implementation | ⚡ | `openspec-apply-change` · `using-git-worktrees` · `subagent-driven-development` · `test-driven-development` | code, tests, commits, `apply.md` |
| 4 | Spec Validation | 📋 | `openspec-verify-change` | `verify.md` |
| 5 | Finalization | 🚢 | `openspec-continue-change` starts it | `finalize.md` · pull request · optional `retrospective.md` |
| 6 | Archival | 📋 | `openspec-archive-change`, run by finalize | updated `openspec/specs/` · archived change |

## See also

- [Workflow overview](workflow.md)
- [Workflow details](workflow-details.md)
- [INTEGRATION.md](../openspec/schemas/superspec/INTEGRATION.md) — Superpowers touch points
