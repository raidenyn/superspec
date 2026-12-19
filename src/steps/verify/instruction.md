---
id: verify-instruction
type: instruction
---

{{include:step-entry}}

Checked tree: before anything below, in the apply worktree (`apply.md`'s `Worktree`, or the checkout holding `apply.md` when it no longer exists), record `git rev-parse HEAD` as `Checked head` and the checked tree of the [checked-tree reference](../../verification/references/checked-tree.md "required") as `Checked tree`. If a required file is missing, stop and report. Commit nothing first: uncommitted code is check 5 FAIL, never committed here. After this record, use the Skill tool to invoke **openspec-verify-change** and run all six checks by the [checks procedure](../../verification/procedures/checks.md "required"). Checks 1 to 5 each come from a command or file read after that record; no earlier result or skill report counts. Check 6 may also cite a current, trustworthy result for the same tree, one produced before the record included. Compute the checked tree again; if it differs, the Overall Decision is FAIL.

Do not archive here; on "Ready for archive", follow the [finalize handoff procedure](../../verification/procedures/ready-finalize.md "conditional"). FAIL for CRITICAL issues, failed `openspec validate`, uncommitted code, a changed checked tree, check 2 not passing, or a required project check that failed, is absent or was produced for another tree; PASS_WITH_WARNINGS for warnings or unverified checks that are not required, recorded in `verify.md`; else PASS. When `verify.md` of the receipt's iteration reads `FAIL` with a `revision pending:` reason, run no check and overwrite nothing: follow convergence; the checks run for the next receipt.

`apply.md` MUST exist first; when missing, follow the [missing apply procedure](../../verification/procedures/missing-apply.md "conditional"). After every apply iteration verify runs; the [convergence procedure](../../verification/procedures/convergence.md "required") routes the outcome. The loop is in the top-level [apply command](../apply/command.md). Copy `Iteration:` from `apply.md`; `verify.md` is overwritten each run.
