---
id: first-change
type: doc
---

# Your first change

This tutorial walks a change from idea to a merged pull request. Install Superspec first ([installation guide](../guides/installation.md)), and keep the [workflow](../concepts/workflow.md) at hand.

## 1. Start and brainstorm

1. Open your repository in an agent harness with OpenSpec and Superpowers installed.
2. Ask for the `openspec-ff-change` skill with a name or description, or start with `openspec-new-change` to create artifacts one at a time. These are skills, not shell commands.
3. Answer the questions that matter; brainstorming asks only for a consequential choice. It writes `brainstorm.md` with an `Outcome` (only `ready` goes on), the review mode (`per-artifact` or `batch`) and policy decisions under "Decided without you". A task file from an accepted feature RFC counts as design approval.
4. Approve the design. The agent then creates `proposal.md`, `design.md`, `specs/*/spec.md`, `tasks.md` and `plan.md` without offering each next step. In `per-artifact` mode each planning artifact is reviewed in its step; in `batch` mode the five are reviewed together at `plan`. If a review stops (`Stopped:` in `brainstorm.md`), resolve it and append `, cleared` to the stop line, then ask the agent to continue.

## 2. Implement and verify

1. Ask for the `openspec-apply-change` skill. The agent creates an isolated worktree, implements the plan with TDD and apply reviews, and writes `apply.md`. Apply reviews have no writable reviewer fix, stop record or outcome line: task reviews keep the executor's fix loop; the whole-branch review re-reviews fixes up to the cap.
2. The apply command runs verification and its convergence loop automatically: verify records `Checked tree` before its checks and writes `verify.md`; a failure returns to apply, and after five iterations the flow stops for you.
3. If the run is interrupted, resume with the matching OpenSpec skill: `openspec-apply-change` continues implementation, and `openspec-continue-change` creates the next artifact the CLI reports (`verify.md` when absent, then `finalize.md`). Planning and head review stops keep their own `Stopped:` or `Head review stopped:` entries, handled in those sections.

## 3. Finalize and archive

1. Ask for `openspec-continue-change` to start `finalize`. The ship flow checks the verified tree, merges back, writes `finalize.md`, syncs specs and archives the change, and opens a draft pull request.
2. Watch the pull request as the agent fixes failing required checks, conflicts and write-access comments. When the ready gate holds, it runs the head review. If the review stops (`Head review stopped:` in the pull request body), keep the pull request a draft, fix the cause, append `, cleared` to that line and ask the agent to continue.
3. Once the head review records a `Head review:` line for the current head, the flow marks the pull request ready, requests review, arms auto-merge and watches until merge or close. A ready pull request with nothing to wait for merges immediately when auto-merge is armed.

If a run is interrupted, resume with the matching OpenSpec skill. After the change is archived, tell the agent to follow `finalize` in `openspec/schemas/superspec/schema.yaml`. Use the `spec-driven` schema to run OpenSpec's own workflow for one change instead.
