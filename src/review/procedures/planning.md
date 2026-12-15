---
id: planning-review
type: procedure
---

# Planning review

Review the artifact of the step that invoked this procedure, with the inputs and slots below and the review's rounds.

## Inputs

The artifacts reviewed, the change's input (the task file when there is one), `brainstorm.md` and every artifact they depend on, directly or indirectly. The question: can the change be implemented correctly from these files alone in a fresh session? The listing goes under "Decided without you" in the change's `brainstorm.md`; finalize copies it into the pull request.

## Slots

- Files the writable fix may change: for a review of one artifact, the files this step wrote (for `specs`, any file under `specs/`), `brainstorm.md` and any other artifact of the change a finding names. For a Batched or catch-up review, only the planning files under review (for the specs, any file under `specs/`) and `brainstorm.md`.
- Stop record: write `Stopped: <reason> in <artifact>` under "Decided without you" in this change's `brainstorm.md`, with the stop list as one block directly before it, so that a list entry belongs to the `Stopped:` entry that follows it. `<artifact>` is the artifact under review; for a Batched or catch-up review it is `batched review of <files>` or `catch-up review of <files>`, in the form the [records reference](../references/records.md "conditional") gives, and a reader takes `<artifact>` from the last ` in ` of the line. Once the owner has appended `, cleared`, go on as the [stop check](recovery.md "conditional") says; for a stop cleared within the same session, run the stop check at that point.

## Mode and sequence

Read the Review mode entry. `per-artifact` runs this artifact's review now and the invoking step waits for its result; `batch` mode defers the review to the `plan` step, where the Batched review covers all the planning artifacts. When the entry is missing or invalid, follow the [review mode rule](../rules/mode.md "conditional"), which owns its validity and the default.

When the review runs, run each round by the [round procedure](round.md "conditional"). At the end of the rounds, or at the cap, follow the [check procedure](check.md "conditional"). When the review stops after the cap, write the slot above and follow the stop check. When the review ends without a stop, its outcome is the [outcomes rule](../rules/outcomes.md "conditional"); when it writes a line, the [records reference](../references/records.md "conditional") gives that line.

At `tasks` in `batch` mode with `Source: criteria`, the Re-check runs by the [re-check procedure](recheck.md "conditional"). In `batch` mode, before the `plan` hand-off, the Batched review runs by the [batch procedure](batch.md "conditional"); a Re-check that switches writes `Catch-up review: pending` and runs one catch-up review.
