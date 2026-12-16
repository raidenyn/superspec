---
id: batch
type: procedure
---

# Batched review

In `batch` mode, `plan` runs the Review rule once, with the [planning inputs](../references/planning-inputs.md "required") covering `proposal.md`, `design.md`, the specs, `tasks.md` and `plan.md`, and also asks whether these artifacts agree with each other. Findings may name any of them; keep them consistent when you fix.

It does not re-check the criteria: the Review guard runs a missing Re-check first. Run its rounds by the [round procedure](round.md "required") with the `reviewer-docs` child role from the [child role marker](../references/child-role.md "required") and, when it ends, record `Batched review: <rounds> rounds, <outcome>` in the Review mode entry and copy it under "Decided without you" by the [records reference](../references/records.md "conditional").

It ends before the hand-off to apply and before `task-run`'s phase report. A round with no critical or high finding ends the review `clean` with no check round, even when low findings were fixed; at the cap, follow the [check procedure](check.md "conditional"); when the review stops, follow the [stop check](recovery.md "conditional"); when it ends without a stop, the [outcomes rule](../rules/outcomes.md "conditional") gives the value. A stop writes no result line; the clear procedure writes one when the owner clears it.
