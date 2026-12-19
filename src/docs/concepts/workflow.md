---
id: workflow
type: doc
---

# Workflow

Six phases, ten steps. OpenSpec owns artifacts; Superpowers supplies execution discipline. Delivered rules are authoritative; see the [flowchart](flow.md).

| Phase | Steps |
|---|---|
| 1. Brainstorm | `brainstorm` |
| 2. Artifact creation | `proposal`, `design`, `specs`, `tasks`, `plan` |
| 3. Code implementation | `apply` |
| 4. Spec validation | `verify` |
| 5. Finalization | `finalize` |
| 6. Archival | run by `finalize` |

Brainstorm tests material assumptions, asks the owner only for a consequential choice and records an `Outcome` (`ready`, `awaiting-owner`, `research` or `blocked`); later steps check it first, and only `ready` allows an artifact. It decides Design (`inline` or `detailed`) and, at `tasks`, Planning (`tasks-only` needs a policy opt-in, else `detailed`); Execution is `direct` unless a detailed plan passes the delegation test. It also picks the review mode: `per-artifact` reviews each artifact in its step; `batch` reviews all five at `plan`. The owner may override; owner-selected `batch` stays at `tasks`, where a `Source: criteria` `batch` re-checks three criteria and a failed or unsure one switches to `per-artifact` with one catch-up review.

`apply` runs in an isolated worktree with TDD, picks its executor from those decisions, ticks a task only with evidence and writes `apply.md`; its reviews use the chosen reviewer and keep the executor's loop.

`verify` records `Checked tree` before six checks, the sixth being the project's required checks; a changed tree fails. PASS or PASS_WITH_WARNINGS proceeds; FAIL returns to apply, stopping after iteration 5.

`finalize` gates on the verified tree, merges back, writes `finalize.md`, archives, opens a draft PR, monitors it, runs the head review over `git diff origin/<base>...HEAD`, then marks ready, requests review, arms auto-merge only when the base branch enforces every required check, and watches.

A capped review may get one reviewer fix, checked for stray writes. A stray write, failed fix or `open after check` writes `Stopped:` in `brainstorm.md` or `Head review stopped:` in the PR body and stops until the owner appends `, cleared`; the head PR stays a draft.

{{include:outcomes}}
