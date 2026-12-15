---
id: stop-check
type: procedure
---

# Stop check

Steps after brainstorm run this before anything else, directly after the question boundary, the review guard included. When a stop made in this session is cleared mid-step, run it at that point.

Read this change's `brainstorm.md`, or the archived one once archived. An entry under "Decided without you" starting `Stopped:` without `, cleared` stops the step: report it in the task thread and end the turn. An uncleared `Stopped:` entry wins over a cleared one: report it and stop, without running the cleared one's check again. When a check round after a clear has stopped with a newer entry and that one is cleared too, process only the newer cleared entry; an older cleared entry still there is finished as its record without running its check again.

The owner clears an entry by appending `, cleared` after dealing with it. With `, cleared`:

- a stray-write or `fix failed` entry: check the fix it names once. When the entry has a stop list, a block directly before it that names the reviewer in use, follow the [clear procedure](clear.md "conditional") after that one check. Without a stop list, written before this rule, clear it as before, with no check round, replace the entry, list `Cleared stop without a stop list: no check round` under "Decided without you", and go on.
- an `open after check` entry runs no check round: replace it with the findings, any change the owner made and the owner's call, and go on.

Whenever you resolve a `Stopped:` entry, an `open after check` one included, the same edit replaces the "awaiting the owner" mark of each entry of that stop's list with the owner's call or the check's result. When a line or state is written, the [records reference](../references/records.md "conditional") gives its grammar and the stop-list states; the batched or catch-up result line is written before the entry is replaced, so an interrupted clear does not run that review again.
