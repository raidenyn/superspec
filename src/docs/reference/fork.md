---
id: fork
type: doc
---

# Fork and differences from upstream

Fork of `danielhanold/superspec` at `e1c8f41`; finalize step 4 borrows the test/merge/test pattern from `obra/superpowers` at `f2cbfbe`. Schema identity stays `name: SuperSpec`, `version: 6` (upstream 4), `openspec/schemas/superspec/`. The copied folder holds only runtime Markdown and the manifest.

- **Skill names**: skills are named, not slash commands; Superpowers 7.0.2.
- **Question boundary**: post-brainstorm steps decide only as `openspec/decision-policy.md` allows, list calls under "Decided without you", and continue (`rules/question-boundary.md`); an accepted RFC task counts as design approval.
- **Design**: `tasks` requires `design` and `specs`, and `design.md` is always written.

## Reviews

- **Reviews**: a separate reviewer reviews planning artifacts and the head. Mode is `per-artifact` (each in its step) or `batch` (all at `plan`); a `Source: criteria` `batch` is re-checked at `tasks` (on a switch it gets one catch-up review; owner-selected `batch` stays at `tasks`); head review runs in every mode. Reviewer order: the owner's instruction, the run mark's `reviewModel` cell, then the session's model; cap `reviewRounds` else 5. Apply reviews use the same reviewer: task reviews keep the executor's loop; the whole-branch review re-reviews fixes to the cap. Outcomes are `clean`, `capped`, `fixed after cap`, `owner cleared`; capped fixes get one read-only check round, with no fix after it. Stops (`Stopped:` or `Head review stopped:`) block until the owner appends `, cleared`; a stopped head review keeps the PR draft. Shared rules: `rules/reviewer.md`, `rules/outcomes.md`, `rules/mode.md`; procedures under `procedures/`, host recipes in `references/`.
- **Executors**: `superpowers:subagent-driven-development` (2a) when available, `superpowers:executing-plans` (2b) or manual fallback; every task follows TDD. Apply's task and whole-branch reviews follow `procedures/apply.md`; planning and head reviews also run separately.
- **Verify**: rules map the report to PASS, PASS_WITH_WARNINGS or FAIL; receipts and `tasks.md` commit after `verify.md`, exempt from clean-worktree checks; unchecked tasks block finalize. Verify records `Checked tree` in the apply worktree before checks; a changed tree fails, and finalize's Gate refuses a different tree. Receipts carry no typed times; FAIL converges through apply to iteration 5.
- **Rule files**: shared decisions live once in `rules/`, `procedures/` and `references/`; steps read them. Cite `entrypoints/` paths (`entrypoints/ship-resume.md`, `entrypoints/head-review.md`), not steps.
- **Hidden instructions**: the CLI omits the `apply:` block once all tasks are ticked; the closing line of `tasks.md` and the `verify` instruction point to `schema.yaml`'s top-level `apply` key.
- **Session checkout**: `apply.md` records `Session checkout` and branch; a session in its own worktree keeps it; apply reviews read the run mark there.
- **Ship flow and escape**: finalize gates the tree, merges back, writes a receipt, archives, opens a draft PR, monitors fixes, runs head review, then marks ready, requests review, arms auto-merge and watches. A missing worktree or detached HEAD takes the `superpowers:finishing-a-development-branch` escape hatch (`pr-created`, `merge-locally`, `kept-as-is`, `discarded`); no worktree or branch is removed; the integration branch stays untouched except an owner merge.
- **Templates**: `brainstorm.md` adds "Decided without you" and Review mode; `apply.md` records the session checkout and branch; `verify.md` and `finalize.md` follow these rules; templates keep names, including `spec.md`.
- **Documents**: no human guides ship; historical docs stay.

See [layout](layout.md).
