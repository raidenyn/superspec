---
id: ship-merge
type: procedure
---

# Merge back

Step 4 runs while no `finalize.md` exists here or archived, after step 3 and before any test, merge or commit. First recheck the tree and heads, since step 3 may have switched or pulled:

- In one checkout (the session checkout is the apply worktree), the [checked tree](../../verification/references/checked-tree.md "required") must still equal `Checked tree`; otherwise it is a failed step reported as the Gate reports a mismatch.
- In two, when `git -C <session checkout> merge-base --is-ancestor <worktree branch> HEAD` succeeds and the two `git rev-parse HEAD` values differ, the session checkout is ahead; that is a failed step before receipt creation, reported as the Gate reports a mismatch, giving both heads and the Gate's recovery.

Then commit a changed `openspec/changes/<change-name>/brainstorm.md` in the apply worktree (`docs(openspec): note finalize calls for <change-name>`); it is outside the checked tree. When the session checkout is the apply worktree there is nothing to merge. Otherwise run the tests in the apply worktree, then `git merge --ff-only <worktree branch>` in the session checkout, then the tests there; a failing test or refused fast-forward is a failed step. Done when `finalize.md` exists here or archived, or in one checkout its checked tree equals `Checked tree`, or in two the merge-base check succeeds and the session and apply-worktree heads equal.
