---
id: planning-review
type: procedure
---

{{include:mode}}

# Planning review

Review the artifact of the step that invoked this procedure. In `batch` mode, defer planning reviews to the `plan` step; at `tasks.md` with `Source: criteria`, run the Re-check and, when it switches, replace the mode with `per-artifact`, write `Catch-up review: pending` and run the catch-up review. In `plan`, run the Batched review before the hand-off and record `Batched review: <rounds> rounds, <outcome>` in the Review mode entry. A per-artifact review runs now and the invoking step waits for its result.
