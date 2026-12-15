---
id: planning-review
type: procedure
---

# Planning review

Review the artifact of the step that invoked this procedure, with the [planning inputs](../references/planning-inputs.md "required") and the review's rounds.

## Mode

Read the Review mode entry. Before deciding it, follow the [review mode rule](../rules/mode.md "required"); it alone owns validity, unsupported values and the default. An accepted `per-artifact` entry runs this review now and the invoking step waits; an accepted `batch` entry defers it to the `plan` step's Batched review.

## Sequence

When the review runs, run each round by the [round procedure](round.md "conditional"). At the end of the rounds, or at the cap, follow the [check procedure](check.md "conditional"). When the review stops after the cap, follow the [stop check](recovery.md "conditional"). When the review ends without a stop, its outcome is the [outcomes rule](../rules/outcomes.md "conditional"); when it writes a line, the [records reference](../references/records.md "conditional") gives that line.

At `tasks` in `batch` mode with `Source: criteria`, the Re-check runs by the [re-check procedure](recheck.md "conditional"). In `batch` mode, before the `plan` hand-off, the Batched review runs by the [batch procedure](batch.md "conditional"). When the owner asks for `per-artifact` review after brainstorm, switch with `Mode: per-artifact` (keep `Source`), add `Catch-up review: pending`, update the listing by the [records reference](../references/records.md "conditional"), and when `proposal.md` exists run one catch-up review by the [catch-up procedure](catch-up.md "conditional").
