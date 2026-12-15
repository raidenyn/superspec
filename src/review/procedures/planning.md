---
id: planning-review
type: procedure
---

# Planning review

Review the artifact of the step that invoked this procedure, with the [planning inputs](../references/planning-inputs.md "required") and the review's rounds.

## Mode

Read the Review mode entry. When it is missing, incomplete, carries a `Re-check: switched` or `Catch-up review:` line, or is `Source: criteria` with `Mode: batch` and any criterion line other than `holds`, follow the [review mode rule](../rules/mode.md "conditional") before deciding: it owns validity and the default. An entry it does not accept is `per-artifact`. An accepted `per-artifact` entry runs this artifact's review now and the invoking step waits for its result; an accepted `batch` entry defers it to the `plan` step, where the Batched review covers all the planning artifacts.

## Sequence

When the review runs, run each round by the [round procedure](round.md "conditional"). At the end of the rounds, or at the cap, follow the [check procedure](check.md "conditional"). When the review stops after the cap, follow the [stop check](recovery.md "conditional"). When the review ends without a stop, its outcome is the [outcomes rule](../rules/outcomes.md "conditional"); when it writes a line, the [records reference](../references/records.md "conditional") gives that line.

At `tasks` in `batch` mode with `Source: criteria`, the Re-check runs by the [re-check procedure](recheck.md "conditional"). In `batch` mode, before the `plan` hand-off, the Batched review runs by the [batch procedure](batch.md "conditional"). A Re-check that switches writes `Catch-up review: pending`; when `proposal.md` exists, run one catch-up review by the [catch-up procedure](catch-up.md "conditional").
