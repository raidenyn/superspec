---
id: batch
type: procedure
---

# Batched review

In `batch` mode, `plan` runs the Review rule once with the planning inputs covering `proposal.md`, `design.md`, the specs, `tasks.md` and `plan.md`, and also asks whether these artifacts agree with each other. Findings may name any of them; keep them consistent when you fix.

It does not re-check the criteria: the Review guard runs a missing Re-check first. Run its rounds by the [round procedure](round.md "required") and record `Batched review: <rounds> rounds, <outcome>` by the [records reference](../references/records.md "conditional") when it ends.

It ends before the hand-off to apply and before `task-run`'s phase report. A stop writes no result line; the stop check writes one when the owner clears it.
