---
id: recheck
type: procedure
---

# Re-check

At `tasks`, in `batch` mode with `Source: criteria`, check every criterion again against the written artifacts before going on.

- All hold: write `Re-check: holds`. Do not review `tasks.md` here: `plan` reviews it.
- One or more fail or are unsure: switch with one edit call that replaces the whole `## Review mode` section of `brainstorm.md`. It sets `Mode: per-artifact` (keeping `Source: criteria`), sets each such line to `fails` or `unsure` with its reason, and adds `Re-check: switched (<criterion>)`, naming the first of them in criterion order, and `Catch-up review: pending`. If one call is not possible, write `Catch-up review: pending` first and `Mode` after it.

After the entry, update "Decided without you": the listed mode becomes `per-artifact`, and add the copies of the `Re-check:` and `Catch-up review:` lines by the [records reference](../references/records.md "conditional"). The `Re-check:` copy is the listing of the switch; add no second entry.

Then run one catch-up review by the [round procedure](round.md "required") and record it: the Review rule with the planning inputs covering those of `proposal.md`, `design.md`, the specs, `tasks.md` and `plan.md` that exist, also asking whether they agree with each other. A `plan.md` not written yet is reviewed at the `plan` step.
