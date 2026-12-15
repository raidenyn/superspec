---
id: review-guard
type: procedure
---

# Review guard

Run only after the stop check: at `plan` before writing the plan, and at the start of the apply phase before implementing. A session resumed after an interruption never sees an earlier step's instruction again. An uncleared `Stopped:` entry stops the step before the guard; a cleared one has its review's line recorded first. Read the Review mode entry. When it is missing, incomplete, carries a `Re-check: switched` or `Catch-up review:` line, or is `Source: criteria` with `Mode: batch` and any criterion line other than `holds`, follow the [review mode rule](../rules/mode.md "conditional") before deciding: it owns validity and the default. An entry it does not accept is `per-artifact`. Then, in order:

1. **Finish an interrupted switch.** Only with `Source: criteria` and when `tasks.md` exists. It is one when either the entry has a `Re-check: switched` or `Catch-up review:` line and a part of the switch is missing: `Mode: per-artifact`; a `Catch-up review:` line; with `Re-check: switched`, its `fails` or `unsure` criterion line; or, under "Decided without you", the `per-artifact` mode or a current copy of the `Re-check:` or `Catch-up review:` line. It is also one when the entry is no longer a valid `batch` entry, "Decided without you" still lists `batch`, and no `Batched review:` line is recorded. Finish it as the [re-check procedure](recheck.md "conditional") describes: check the criteria again and add every missing part. Keep a recorded catch-up outcome; when none is recorded, write `Catch-up review: pending`; add no `Re-check: switched` line when every criterion holds, because that switch is the owner's request.
2. **Run the Re-check.** In `batch` mode with `Source: criteria`, `tasks.md` exists and no `Re-check:` line, run it by the [re-check procedure](recheck.md "conditional").
3. **Run a pending catch-up review.** When the entry reads `Catch-up review: pending`, run it by the [catch-up procedure](catch-up.md "conditional") over those of `proposal.md`, `design.md`, the specs, `tasks.md` and `plan.md` that exist.
4. **Run the Batched review.** In `batch` mode, when `plan.md` exists and there is no `Batched review:` line, run the [Batched review](batch.md "conditional").

The guard runs no review when none is due. Do not hand off or implement before the guard has finished. An interrupted per-artifact review of `plan.md` is not resumed.
