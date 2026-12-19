---
id: planning-review
type: procedure
---

# Planning review

Review the artifact of the step that invoked this procedure, with the [planning inputs](../references/planning-inputs.md "required") and the review's rounds.

## Mode

Read the Review mode entry. Before deciding it, follow the [review mode rule](../rules/mode.md "required"); it alone owns validity, unsupported values and the default. An accepted `per-artifact` entry runs this review now and the invoking step waits; an accepted `batch` entry defers it to the `plan` step's Batched review. While a `Revision: pending` line exists, dispatch no review.

## Sequence

When the review runs, run each round by the [round procedure](round.md "conditional") with the `reviewer-docs` child role from the [child role marker](../references/child-role.md "conditional"). A round with no critical or high finding ends the review `clean` with no check round, even when low findings were fixed; at the cap, follow the [check procedure](check.md "conditional"). When the review stops after the cap, follow the [stop check](recovery.md "conditional"). When the review ends without a stop, its outcome is the [outcomes rule](../rules/outcomes.md "conditional"); when it writes a line, the [records reference](../references/records.md "conditional") gives that line.

At `tasks` in `batch` mode with `Source: criteria`, the Re-check runs by the [re-check procedure](recheck.md "conditional"). In `batch` mode, before the `plan` hand-off, the Batched review runs by the [batch procedure](batch.md "conditional"). When the Review mode entry reads `Catch-up review: pending`, whether from a switch or the owner's later request, run one catch-up review by the [catch-up procedure](catch-up.md "conditional").
