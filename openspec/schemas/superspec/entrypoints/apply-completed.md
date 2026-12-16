# Apply completed

The OpenSpec lifecycle hook `change.apply.completed` runs this operation after the last task is ticked; the plain-text closing line of `tasks.md` is the fallback when a consumer's `openspec/config.yaml` has no lifecycle action yet.

Write `apply.md` by the [receipt procedure](../procedures/receipt.md) per `templates/apply.md`, then produce `verify.md` by the verify instruction (`openspec instructions verify`) and react by the [convergence procedure](../procedures/convergence.md): PASS or PASS_WITH_WARNINGS continues to finalize (`openspec instructions finalize`); FAIL loops back to apply or an artifact fix, and iteration > 5 stops and reports.
