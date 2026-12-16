---
id: ship-head-review-clear
type: procedure
---

# Cleared head review stop

A `, cleared` line starts no review round; guard passed branch, ancestry, stop-list checks; listings are replaced or added, never twice.

## Stray write or fix failed with a stop list

Take the stop list's `open` and `fixed by the reviewer` entries and the fixer's files, never files of already fixed findings. Check the fix once against the worktree and commits since `<stopped sha>`. List the finding, fix, stray files and owner's call under "Decided without you" in archived `brainstorm.md`. Commit the fix's remaining changes (the fixer's listed files, files those findings name, kept stray files less any dropped) and archived `brainstorm.md`; this commit leaves the awaiting marks in place. If archived `brainstorm.md` committed since `<stopped sha>` already has `check round: clean` in place of those marks, a clean check ran before an interruption: run no check round and go on to the tests and push below, `<model>` the reviewer of a committed `Reviewer for head:` listing of that check round, else the stop list's.

Otherwise run the [check round](../../review/procedures/check.md "conditional") on that HEAD, on the reviewer the stop list records as in use, with the head review's inputs and question plus the stop list and the owner's call: what of the reviewer's fix the owner kept and which findings the owner left open. With no critical or high finding, commit its listings, put `check round: clean` in place of the awaiting marks in archived `brainstorm.md`, run the tests, push once by the Push rule and monitor until the ready gate holds; if PR head moved, follow [moved head](moved-head.md "conditional"); then replace the line with `Head review: <rounds> rounds, reviewer <model>, fixed after cap, head <sha>`, `<model>` the check round's reviewer, or `owner cleared` in place of `fixed after cap` when neither the worktree nor those commits hold the fix (the finding is listed as left open by the owner). List the same in the PR body (outcome replacing awaiting marks) and archived `brainstorm.md`.

With a critical or high finding in the check round, commit and push nothing further, and in one `gh pr edit <n> --body-file <file>` replace the cleared line with `Head review stopped: <rounds> rounds, reviewer <model>, open after check <findings>, head <HEAD>`, `<model>` the check round's reviewer, give resolved entries the owner's call in place of awaiting marks, and add the new stop's list (check round's critical and high findings and reviewer in use) as awaiting the owner; change archived `brainstorm.md` the same way, report to the owner and end the turn. If the check round fails for good, leave the line as is; on resume commit nothing already committed and run the check round again.

Other cleared lines (`open after check`, and a stray write or `fix failed` without a stop list) follow the [other cleared procedure](head-review-clear-other.md "conditional"). Resolving a head stop replaces the awaiting marks with the outcome or owner's call in both PR body and archived `brainstorm.md`. Draft PR creation keeps the line when rewriting orientation.
