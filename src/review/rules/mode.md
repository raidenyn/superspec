---
id: mode
type: rule
---

# Review mode

Decide the review mode at the end of brainstorm, once the approach is agreed. Decide it yourself: do not ask the owner which mode to use.

The mode is `batch` only when every criterion below holds. A criterion that fails, or that you cannot settle, makes it `per-artifact`.

1. **Scope**: 2 or fewer capabilities touched, new or modified.
2. **No breaking spec change**: no REMOVED or RENAMED requirement, and no incompatible change of behaviour existing users rely on.
3. **No migration**: no data, config or install migration, and no rollback plan needed.
4. **Small work**: 8 or fewer `- [ ]` checkboxes in `tasks.md`; at brainstorm, the number you expect.
5. **No sensitive area**: nothing touching security, permissions, money, data loss or irreversible actions, and nothing a row of `openspec/decision-policy.md` marks Ask or Stop. Only rows whose situation describes the change's planned work count: rows that start "In a conductor run:", rows about pull request comments and the catch-all row ("No row fits") do not count. Without a readable policy, only the named areas apply.

**Owner override.** When the change's task file, or the owner unprompted during brainstorm, names `batch` or `per-artifact` for review, that mode wins over the criteria in either direction. Record it as `Source: owner (task file)` or `Source: owner (brainstorm)`. The Re-check does not change it. Never set an override yourself.

An owner who asks for `per-artifact` review after brainstorm, while the mode is `batch`, gets it: set `Mode: per-artifact` (keep `Source`) and, if `proposal.md` already exists, add `Catch-up review: pending`, written as the Re-check's switch is. In either case, update the mode listed under "Decided without you". If `proposal.md` exists, the planning review dispatches the catch-up by its catch-up procedure, `procedures/catch-up.md`; the Review guard dispatches a pending `Catch-up review:` line at `plan` and at the apply phase start. Later artifacts are reviewed at their steps.

**Validity.** The entry is valid when `Mode` and `Source` each carry one of their values and, for `Source: criteria` with `Mode: batch`, all five criterion lines read `holds`. A change whose `brainstorm.md` has no valid entry is `per-artifact`. So is an entry with a `Re-check: switched` or `Catch-up review:` line, whatever `Mode:` says: it is not a `batch` entry. With an owner source the criterion lines may be left out. A missing or invalid entry is `per-artifact`.

Write the entry in the `## Review mode` section of the change's `brainstorm.md` with the lines the template gives. Later steps add the lines of [the review records](../references/records.md "conditional"). List the mode, and the override when there is one, under "Decided without you" in `brainstorm.md`.
