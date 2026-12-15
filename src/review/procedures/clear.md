---
id: clear
type: procedure
---

# Clearing a stop

The clear procedure owns every cleared `Stopped:` entry. First check the interruption exception: when the entry's stop list already carries `check round: clean` in place of its "awaiting the owner" marks, or its batched or catch-up result line is already written, a clean check round ran before an interruption. Run neither check again: replace the entry with its record as the clean path below does, without listing again, and go on.

## A listed stray-write or `fix failed` entry

After the one check of the fix against its `<artifact>`, run that review's [check round](check.md "conditional") from the stop list, on the reviewer the stop list records as in use, with the [planning inputs](../references/planning-inputs.md "required") of the stopped step (for a batched or catch-up review, those of that review), the list's findings and fixes, and the owner's call: what of the reviewer's fix the owner kept and which findings the owner left open.

With no critical or high finding, in one edit list the check round's findings and fixes, put `check round: clean` in place of the stop list's "awaiting the owner" marks and write the result line by the [cleared result line](clear-result.md "conditional") when there is one; then replace the entry with the finding, the fix (none if the owner reverted it), the stray files and the owner's call, and go on.

With a critical or high finding, in one edit call replace the entry with its record (the finding, the fix, the stray files and the owner's call), put the stop list entries' owner's call in place of their "awaiting the owner" mark, and add the new stop's list (the check round's critical and high findings and the reviewer in use, awaiting the owner) followed by `Stopped: open after check <findings> in <artifact>`; `<artifact>` is the planning files the check round's findings name, else those under review. If one call is not possible, add the new list and entry first. Write no result line, report the new entry to the owner and stop. If the check round fails for good, leave the entry as it is; the check round runs again on resume.

## Other cleared entries

- `open after check`: run no check round. Replace the entry with the findings, any change the owner made and the owner's call, replace the stop list's marks in the same edit, write the result line by the cleared result line when there is one, and go on.
- `stray write` or `fix failed` with no stop list, written before this rule: check the fix it names once against its `<artifact>`, with no check round. Replace the entry with the finding, the fix (none if the owner reverted it), the stray files and the owner's call, list `Cleared stop without a stop list: no check round` under "Decided without you", add the result line as before by the cleared result line when there is one, and go on.
