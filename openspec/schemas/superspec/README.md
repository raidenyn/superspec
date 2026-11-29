# Superspec Schema

Version 6. An OpenSpec schema that runs OpenSpec's artifact workflow with Superpowers' execution skills as one workflow.

[schema.yaml](./schema.yaml) holds the rules. This document and [INTEGRATION.md](./INTEGRATION.md) only describe them; where they differ, the schema wins.

## Purpose

OpenSpec manages the "what" (proposal, specs, design, tasks). Superpowers manages the "how" (brainstorming, plans, execution). Used side by side, three problems appear:

1. **Duplicate outputs**: brainstorming writes design documents under `docs/superpowers/`, and the OpenSpec change holds overlapping ones.
2. **Task fragmentation**: `tasks.md` and the Superpowers plan describe the same work in separate places.
3. **Manual orchestration**: nothing says which skill comes next.

A custom schema addresses them through OpenSpec's own extension point: the CLI validates and lists it, each change can pick it or another schema, and no skill file is modified.

## Workflow

```text
brainstorm ──→ proposal ──→ specs ──→ tasks ──→ plan ──→ apply ──→ verify ──→ finalize
     │
     └──→ design
```

Each node generates one artifact in the change folder (`specs` one file per capability). `apply` is both a node (the `apply.md` receipt) and the top-level `apply:` block (the implementation instruction). `finalize` is the ship flow, from a verified change to a merged pull request.

## Skills

| Schema step | Skill |
|---|---|
| brainstorm | `superpowers:brainstorming` |
| plan | `superpowers:writing-plans` |
| apply | `openspec-apply-change` (runs the phase) |
| apply | `superpowers:using-git-worktrees` |
| apply | `superpowers:subagent-driven-development`, or `superpowers:executing-plans` without subagent support |
| verify | `openspec-verify-change` |
| finalize | `openspec-archive-change` |
| finalize, escape hatch only | `superpowers:finishing-a-development-branch` |

Where a skill would stop, ask or hand off differently, the step that runs it overrides that in its instruction.

## Usage

The repository supplies the decision policy, `openspec/decision-policy.md`, which governs questions after brainstorm.

| To | Use the skill |
|---|---|
| Start a change, naming the `superspec` schema unless it is the project default | `openspec-new-change` |
| Create the next artifact, including `verify` and `finalize` | `openspec-continue-change` |
| Create the planning artifacts up to `plan` in one go | `openspec-ff-change` |
| Implement | `openspec-apply-change` |
| Verify | `openspec-verify-change` |

- `openspec-ff-change` creates only what the apply phase depends on, which does not include `design`. Create `design` with `openspec-continue-change` if brainstorming did not already write `design.md`.
- `finalize` archives the change itself, so there is no separate archive step. After the archive the change no longer resolves by name; to resume, follow the `finalize` instruction in [schema.yaml](./schema.yaml).
- To use OpenSpec's own workflow for one change, start it with the `spec-driven` schema.

## Fork

Forked from [danielhanold/superspec](https://github.com/danielhanold/superspec) at commit `e1c8f41`. Differences in this schema folder:

- **Skill names**: instructions and templates name skills instead of slash commands.
- **Question boundary**: every step after brainstorm decides by the repository's policy file, `openspec/decision-policy.md`, records the calls under "Decided without you", and goes on to the next step without asking.
- **RFC approval**: a task file from an accepted feature RFC counts as brainstorming's design approval.
- **Skill overrides**: each step that runs a skill overrides its conflicting stops and handoffs (no design doc under `docs/superpowers/`, no plan review or execution choice, worktree consent, path and branch fixed, no branch finishing after apply, no archiving after verify, fixed archive answers).
- **Design**: `design.md` is always written, though `tasks` still does not require it.
- **Verify**: fixed rules map the report to PASS, PASS_WITH_WARNINGS or FAIL; the receipts and `tasks.md` are committed after `verify.md` and exempt from the clean-worktree check; pushed commits are no longer checked; unchecked tasks block finalize.
- **Hidden instructions**: `apply` and `verify` point to the schema file for the `apply:` block, which the CLI stops showing once every task is ticked.
- **Session checkout**: the checkout the session started in replaces the assumed main checkout; `apply.md` records it, and a session already in its own worktree creates no second one.
- **No cleanup**: no worktree or branch is removed, and the local integration branch is left alone except for a local merge the owner asks for.
- **Ship flow**: replaces merging back, pushing and offering a pull request. It resumes where it stopped, archives the change, and carries a draft pull request through checks, review and auto-merge to merge. The reviewer orientation lives in the pull request body.
- **No onboarding comment**: the comment subroutine and its marker are gone.
- **Branch and worktree fallbacks**: on the integration branch, finalize moves to `change/<change-name>` instead of the escape hatch; a missing worktree or detached HEAD takes the escape hatch, whose options and re-entry are defined. The feature branch is pulled only fast-forward, from `origin`.
- **Apply step 0**: records the session checkout and branch, and commits modified as well as untracked change files.
- **Templates**: `brainstorm.md` gains "Decided without you"; `apply.md` records the session checkout and branch; `verify.md` and `finalize.md` follow the rules above, with the cleanup and comment fields replaced.
- **Version**: 6 (upstream 4).
- **Documents**: this file and `INTEGRATION.md` are trimmed; version history, lifecycle walkthrough, cheat sheet, migration notes and references to files outside the schema are gone.
