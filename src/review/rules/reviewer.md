---
id: reviewer
type: rule
---

# Reviewer and cap

Choose the reviewer and the round cap with this rule before every review. The round, fix and check procedures own what the review then does.

## Reviewer

The reviewer is the first of these that applies.

1. **The owner's instruction.** A reviewer model the owner named for reviews in the task thread (outside a conductor run, the session), read by the [selection mechanics](../references/selection.md "conditional"). It holds for every later review of the change until the owner changes it, unless the owner limited it. List it once as `Reviewer: <used> for <scope> (owner instruction: "<words>")`, `<used>` the cell, model id or host alias that ran; `<scope>` is `all reviews` or the reviews it was limited to (`planning reviews`, `apply reviews`, `head review`, an artifact id, or `this review`). A changed instruction adds a new line. A withdrawal ("go back to the default") is listed as `Reviewer: default for <scope> (owner instruction: "<words>")` and leaves no instruction for that scope. A message naming no model or family ("use a strong model") is not used: list it as `Reviewer instruction not used: "<words>"`. Without a visible thread (a resumed or compacted session, a new session for apply), the newest such line whose scope covers the current review is the owner's instruction; a `this review` line covers no later review.
2. **The run mark's cell.** Read `<git dir>/agent-harness/conductor-run.json`, never write it. `<git dir>` is `git -C <Session checkout> rev-parse --git-dir` once the change's `apply.md` records a `Session checkout`, else `git rev-parse --git-dir`. The reviewer runs on its `reviewModel` cell: split it at the first `/` and the last `#` into instance, model id and effort, then read it by the selection mechanics.
3. **A separate child agent on the session's own model.**

Host routing files and agent definitions (`AGENTS.md`, `CLAUDE.md`, a host's reviewer agent, a skill's model advice such as Superpowers' Model Selection) are not the owner's instruction and never change the reviewer.

A cell applies on every session host; never treat it as not applying. The selection mechanics map its instance to the host whose CLI recipe starts the child; the [Claude Code](../references/claude-code.md "conditional") and [OpenCode](../references/opencode.md "conditional") references give that host's read-only and writable recipes, and the [failed round mechanics](../references/failure.md "conditional") say how its failure shows. The recipes leave no file in the worktree. When the host's CLI is not installed or not allowed, or no mapping starts a child on that model, the round has failed with the reason `cannot start`; the cell has not failed to apply.

## Cap

The cap is the run mark's `reviewRounds`, else 5. The owner's instruction does not change it; the apply phase's task reviews keep the executor's fix loop and cap (Apply reviews). A missing or invalid field, or a cell without three non-empty parts, takes its default — the next reviewer in this order, or the cap of 5 — and is listed under "Decided without you".
