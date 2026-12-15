---
id: ship-merge
type: procedure
---

# Merge back details

In one checkout the session checkout is the apply worktree: its [checked tree](../../verification/references/checked-tree.md "required") must equal `Checked tree`, else this is a failed step reported as the Gate reports a mismatch, and there is nothing to merge. In two, when `git -C <session checkout> merge-base --is-ancestor <worktree branch> HEAD` succeeds and the two `git rev-parse HEAD` values differ, the session checkout is ahead: that is a failed step before receipt creation, reported as the Gate reports a mismatch, giving both heads and the Gate's recovery. Otherwise run the tests in the apply worktree, then `git merge --ff-only <worktree branch>` in the session checkout, then the tests there; a failing test or refused fast-forward is a failed step. Done when `finalize.md` exists here or archived, or in one checkout its checked tree equals `Checked tree`, or in two the merge-base check succeeds and the session and apply-worktree heads equal.
