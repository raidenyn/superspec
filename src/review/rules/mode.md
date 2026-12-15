---
id: mode
type: rule
---

# Review mode

Decide the review mode at the end of brainstorm, once the approach is agreed, without asking the owner. When you apply a criterion or an owner override, follow the [mode criteria and override](../references/mode-criteria.md "conditional"); it owns the five criteria and the owner source forms.

**Validity.** The entry is valid when `Mode` is `batch` or `per-artifact`, `Source` is `criteria`, `owner (task file)` or `owner (brainstorm)`, and, for `Source: criteria` with `Mode: batch`, all five criterion lines read `holds`. Any other value, a missing or incomplete entry, or an entry with a `Re-check: switched` or `Catch-up review:` line is invalid: the mode is `per-artifact`. With an owner source the criterion lines may be left out.

An owner who asks for `per-artifact` review after brainstorm gets it only while the mode is `batch`: set `Mode: per-artifact` (keep `Source`), and, when `proposal.md` already exists, add `Catch-up review: pending` and update "Decided without you"; a request before `proposal.md` exists writes no pending line. A request while the mode is already `per-artifact` changes nothing and starts no catch-up. Planning and the Review guard dispatch a pending line; later artifacts are reviewed at their steps.

List the mode and any override under "Decided without you".
