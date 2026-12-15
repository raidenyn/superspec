---
id: clear
type: procedure
---

# Clearing a listed stop

For a cleared stray-write or `fix failed` entry with a stop list, after the one check of the fix, run that review's [check round](check.md "conditional") from the stop list, on the reviewer the stop list records as in use, with the planning inputs of the stopped step (for a batched or catch-up review, those of that review), the list's findings and fixes, and the owner's call: what of the reviewer's fix the owner kept and which findings the owner left open.

With no critical or high finding, in one edit list the check round's findings and fixes, put `check round: clean` in place of the stop list's "awaiting the owner" marks and write the batched or catch-up result line when there is one; then replace the entry with the finding, the fix (none if the owner reverted it), the stray files and the owner's call, and go on. Listings written here are replaced or added, never added twice, so a re-run after an interruption does not repeat them. An entry whose stop list already carries `check round: clean` in place of its marks, or whose batched or catch-up result line is already written, had a clean check round before an interruption: do not run it again; replace the entry and go on.

With a critical or high finding, in one edit call replace the entry with its record (the finding, the fix, the stray files and the owner's call), put the stop list entries' owner's call in place of their "awaiting the owner" mark, and add the new stop's list (the check round's critical and high findings and the reviewer in use, awaiting the owner) followed by `Stopped: open after check <findings> in <artifact>`; `<artifact>` is the planning files the check round's findings name, else those under review, in the form the records reference gives. If one call is not possible, add the new list and entry first. Write no result line, report the new entry to the owner and stop.

If the check round fails for good, leave the entry as it is; the check round runs again on resume.

## The batched or catch-up result line

When the cleared entry's `<artifact>` starts `batched review of` or `catch-up review of`, replace `Catch-up review: pending` with `Catch-up review: <rounds> rounds, <outcome>`, or add the `Batched review: <rounds> rounds, <outcome>` line, and replace or add its copy under "Decided without you"; leave a line that is already there. `<rounds>` is the cap that review used: the run mark's `reviewRounds`, else 5, or the current cap if a changed run mark hides it. `<outcome>` is `fixed after cap`, or `owner cleared` when no fix was kept, and always `owner cleared` for an `open after check` entry. The Review guard then does not run that review again.
