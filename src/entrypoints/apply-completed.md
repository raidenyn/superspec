---
id: apply-completed
type: instruction
---

# Apply completed

{{include:step-entry}}

The OpenSpec `change.apply.completed` lifecycle hook runs this after the last task is ticked; the plain-text closing line of `tasks.md` is the fallback when a consumer has no lifecycle action configured.

Then act only on the first matching state, so re-entry is safe:

1. No `apply.md` receipt: before writing the first receipt, complete any outstanding whole-branch review by the [apply reviews procedure](../review/procedures/apply.md "conditional") and its [whole-branch loop](../steps/apply/review-branch.md "conditional"); resume the ledger loop if it was interrupted. Do not write the receipt while a commit after the whole-branch review is unreviewed, except after the cap and except commits of the verify loop after the first receipt. Then write `apply.md` by the [receipt procedure](../steps/apply/receipt.md "required") per `templates/apply.md` with `Iteration: 1`, and continue to verify.
2. Receipt exists, but `verify.md` is missing or its `Iteration` differs from `apply.md`: produce `verify.md` by the [verify instruction](../steps/verify/instruction.md) and react by the [convergence procedure](../verification/procedures/convergence.md "required").
3. Same-iteration `verify.md` Overall Decision is `PASS` or `PASS_WITH_WARNINGS`: rewrite nothing; go to [finalize](../steps/finalize/instruction.md), which follows [ship resume](../shipping/procedures/resume.md "conditional").
4. Same-iteration `verify.md` Overall Decision is `FAIL`: follow convergence — fix code or artifacts or add tasks, commit, write the next receipt iteration and verify again; this verify-loop path continues without a new whole-branch review; iteration > 5 stops and reports.
