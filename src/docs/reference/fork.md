---
id: fork
type: doc
---

# Fork and differences from upstream

Fork of `danielhanold/superspec` at `e1c8f41`; finalize step 4 borrows the test/merge/test pattern from `obra/superpowers` at `f2cbfbe`. Schema identity stays `name: SuperSpec`, `version: 6` (upstream 4), `openspec/schemas/superspec/`. The copied folder holds only runtime Markdown and the manifest.

- **Skill names**: named, not slash commands.
- **Question boundary**: post-brainstorm steps decide only as `openspec/decision-policy.md` allows, list calls under "Decided without you", and continue (`rules/question-boundary.md`); an accepted RFC task counts as design approval.
- **Design**: `tasks` requires `design` and `specs`; `design.md` is always written.

## Reviews

- **Reviews**: a separate reviewer reviews planning artifacts and the head. Mode is `per-artifact` (each in its step) or `batch` (all at `plan`); a `Source: criteria` `batch` is re-checked at `tasks` (on a switch it gets one catch-up review; owner-selected `batch` stays at `tasks`); head review runs in every mode. Reviewer order: the owner's instruction, then the session's model; cap: the owner's instruction, else 5; a separate child agent runs it, trusted. Apply reviews: task reviews keep the executor's loop; the whole-branch loop re-reviews fixes to the cap. Outcomes `clean`, `capped`, `fixed after cap`, `owner cleared`; capped fixes get one read-only check round, no fix after. Stops (`Stopped:` or `Head review stopped:`) block until `, cleared`; a stopped head keeps the PR draft. Rules `rules/reviewer.md`, `rules/outcomes.md`, `rules/mode.md`; procedures and mechanics in `procedures/` and `references/`.
- **Executors**: chosen from the recorded Work decisions, not the environment: direct (tasks-only), `superpowers:executing-plans` (2b) or, when the delegation test passes, `superpowers:subagent-driven-development` (2a); every task follows TDD and ticks with evidence. Apply's task and whole-branch reviews follow `procedures/apply.md`; planning and head reviews also run separately.
- **Verify**: rules map the report to PASS, PASS_WITH_WARNINGS or FAIL; receipts and `tasks.md` commit after `verify.md`, exempt from clean-worktree checks; unchecked tasks block finalize. Verify records `Checked tree` in the apply worktree before checks; a changed tree fails, and finalize's Gate refuses another tree. Receipts carry no typed times; FAIL converges through apply to iteration 5.
- **Rule files**: shared decisions live once in `rules/`, `procedures/` and `references/`; steps read them. Cite `entrypoints/` paths (`entrypoints/ship-resume.md`, `entrypoints/head-review.md`), not steps.
- **Hidden instructions**: once all tasks are ticked the CLI omits the `apply:` block; the `change.apply.completed` lifecycle action points to `entrypoints/apply-completed.md`, and the plain-text `tasks.md` closing line falls back to `schema.yaml`'s `artifacts[id=apply].instruction` and `apply:` keys, active or archived.
- **Session checkout**: `apply.md` records `Session checkout` and branch; a session in its own worktree keeps it.
- **Ship flow and escape**: finalize gates the tree, merges back, writes a receipt, archives, opens a draft PR, monitors fixes, runs head review, then marks ready, requests review, arms auto-merge and watches. A missing worktree or detached HEAD takes the `superpowers:finishing-a-development-branch` escape hatch (`pr-created`, `merge-locally`, `kept-as-is`, `discarded`); no worktree or branch is removed; the integration branch stays untouched except an owner merge.
- **Templates**: `brainstorm.md` adds Outcome, Work decisions, Review mode and "Decided without you"; `apply.md` records the session checkout; `verify.md` and `finalize.md` follow; templates keep their names.
- **Documents**: current generated docs; root README.

See [layout](layout.md).
