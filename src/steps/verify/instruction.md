---
id: verify-instruction
type: instruction
---

{{include:step-entry}}

Checked tree: before anything below, in the apply worktree (`apply.md`'s `Worktree`, or the checkout holding `apply.md` when it no longer exists), record `git rev-parse HEAD` as `Checked head` and the checked tree of the [checked-tree reference](../../verification/references/checked-tree.md "required") as `Checked tree`. If that or any required file cannot be loaded, stop and report it. Commit nothing first: uncommitted code is a check 5 FAIL, never committed here. After this record, use the Skill tool to invoke **openspec-verify-change** and run all five checks fresh, each from a command run or file read after the record: no earlier result or the skill's report counts. Run them by the [checks procedure](../../verification/procedures/checks.md "conditional") and record them with the template. Afterward compute the checked tree again; if it differs, the Overall Decision is FAIL.

Where the skill says "Ready for archive", go on to `finalize` instead; do not archive here. FAIL for any CRITICAL issue, failed check, failed `openspec validate`, uncommitted code or changed checked tree; PASS_WITH_WARNINGS for warnings or unverified checks, recorded in `verify.md`; otherwise PASS.

`apply.md` MUST exist first, as the DAG enforces; if it is missing, run `openspec-apply-change` first. After every apply iteration verify runs, and the [convergence procedure](../../verification/procedures/convergence.md "required") routes the outcome; the loop is also in the top-level [apply command](../apply/command.md), because `openspec instructions apply` omits it once every task is ticked. Copy `Iteration:` from `apply.md`; `verify.md` is overwritten each run.

The five checks: (1) structural validation `openspec validate --all --json`; (2) task completion in `tasks.md`; (3) delta spec sync state; (4) design/specs coherence; (5) implementation signal.
