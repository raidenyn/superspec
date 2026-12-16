# Apply completed

Question boundary: follow the [question boundary](../rules/question-boundary.md) for the whole step.

Stop check: before anything else in this step, follow the [stop check](../procedures/recovery.md). It runs before any review guard. If either file cannot be loaded, stop and report the missing file.

The OpenSpec `change.apply.completed` lifecycle hook runs this after the last task is ticked; the plain-text closing line of `tasks.md` is the fallback when a consumer has no lifecycle action configured.

Before the state check, if a whole-branch review is still outstanding, complete it by the [apply reviews procedure](../procedures/apply.md) and its [whole-branch loop](../procedures/review-branch.md); do not write the receipt while a commit after the whole-branch review is unreviewed, and resume the ledger loop if it was interrupted.

Then act only on the first matching state, so re-entry is safe:

1. No `apply.md` receipt: write it by the [receipt procedure](../procedures/receipt.md) per `templates/apply.md` with `Iteration: 1`, then continue to verify.
2. Receipt exists, but `verify.md` is missing or its `Iteration` differs from `apply.md`: produce `verify.md` by the verify instruction (`openspec instructions verify`) and react by the [convergence procedure](../procedures/convergence.md).
3. Same-iteration `verify.md` Overall Decision is `PASS` or `PASS_WITH_WARNINGS`: rewrite nothing; go to finalize (`openspec instructions finalize`), which follows [ship resume](../procedures/resume.md).
4. Same-iteration `verify.md` Overall Decision is `FAIL`: follow convergence — fix code or artifacts or add tasks, commit, write the next receipt iteration and verify again; iteration > 5 stops and reports.
