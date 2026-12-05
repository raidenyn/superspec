# Retrospective: verify-shipped-tree

## Wins
- The receipt-excluded hash was proven before any schema text (scratch trial at planning), and again on the change itself: after the receipts commit the checked tree stayed `2628182…`, the value verify recorded.
- Nine review rounds over the planning artifacts (five batched, one on Fable, the final branch review) each found a real hole in finalize re-entry: a session checkout ahead of the worktree branch, a missing apply worktree, calls noted before the merge, and the single-checkout case where step 4's "Done when" was always true.

## Misses
- The final review found the single-checkout "Done when" gap after six planning reviews had passed it; the guard in step 4's text and its "Done when" were written separately and drifted.
- The finalize and verify behaviour scenarios were read and walked through, not run (`verify.md`).
- `proof/instructions-finalize.txt` predates the last fix.

## Plan deviations
- The plan's expected count of `rules/checked-tree.md` in `schema.yaml` was 2; it is 3 after a sentence added by the Fable review.
- The recipe gained `cd "$(git rev-parse --show-toplevel)"` and a sixth trial case (run from a subdirectory) after the final review.
- The spec's one-checkout step 4 clause was reworded by the controller after the re-review.

## Skill/workflow compliance
- No git identity was configured; commits set `Shadow <shadow@nagaev.me>` per command, on the owner's answer.
- An implementer's fix round ran its trial inside the apply worktree and committed three stray commits; the unpushed branch was reset to the last good commit and the trial re-run in the scratchpad.
- The plan's review cap was reached at five rounds (`capped`); the owner then asked for one more review on Fable.

## Surprises
- Keeping the session-checkout head check keyed on "step 4 is done" made it unreachable, because step 4's own "Done when" was changed to require equal heads.
- `brainstorm.md` had to leave the hash: the question boundary lets verify and finalize append to it while they run.

## Promote candidates
- Trial and proof steps handed to subagents should name a scratch directory and forbid `cd` into the repository; a guard that refuses commits outside the named paths would have caught the stray commits.
- A step's guard and its "Done when" should be written as one condition, so a resumed run cannot skip the guard.
