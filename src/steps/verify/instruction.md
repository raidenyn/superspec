---
id: verify-instruction
type: instruction
---

{{include:step-entry}}

Checked tree: before anything below, in the apply worktree (`apply.md`'s `Worktree`, or the checkout holding `apply.md` when it no longer exists), record `git rev-parse HEAD` as `Checked head` and the checked tree of the [checked-tree reference](../../verification/references/checked-tree.md "required") as `Checked tree`. If a required file is missing, stop and report it. Commit nothing first: uncommitted code is check 5 FAIL, never committed here. After this record, use the Skill tool to invoke **openspec-verify-change** and run all five checks fresh, each from a command or file read after the record, with no earlier result or skill report counting, by the [checks procedure](../../verification/procedures/checks.md "required"), recording them with the template. Compute the checked tree again; if it differs, the Overall Decision is FAIL.

Do not archive here; on "Ready for archive", follow the [finalize handoff procedure](../../verification/procedures/ready-finalize.md "conditional"). FAIL only for CRITICAL issues, failed `openspec validate`, uncommitted code or changed checked tree; PASS_WITH_WARNINGS for warnings or unverified checks recorded in `verify.md`; else PASS.

`apply.md` MUST exist first; when missing, follow the [missing apply procedure](../../verification/procedures/missing-apply.md "conditional"). After every apply iteration verify runs; the [convergence procedure](../../verification/procedures/convergence.md "required") routes the outcome. The loop is also in the top-level [apply command](../apply/command.md); `openspec instructions apply` omits it once every task is ticked. Copy `Iteration:` from `apply.md`; `verify.md` is overwritten each run.
