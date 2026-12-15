---
id: ship-gate
type: procedure
---

# Gate

Step 1 runs before any test, merge or commit. While no `finalize.md` exists here or archived:

- `verify.md`'s Overall Decision is PASS or PASS_WITH_WARNINGS, and every task in `tasks.md` is `- [x]`.
- `git -C <apply worktree> status --porcelain` prints nothing except an uncommitted `openspec/changes/<change-name>/retrospective.md` or `openspec/changes/<change-name>/brainstorm.md`; name each file it finds.
- The [checked tree](../../verification/references/checked-tree.md "required") computed in the apply worktree equals `verify.md`'s `Checked tree`. If that file is missing, stop and report it.
- When the session checkout is not the apply worktree and `git -C <session checkout> merge-base --is-ancestor <worktree branch> HEAD` succeeds, `git -C <session checkout> rev-parse HEAD` equals `git -C <apply worktree> rev-parse HEAD`.

In every clause the checkout holding `apply.md` stands in for a missing apply worktree. A missing or different `Checked tree`, or a different head, means the tree being shipped is not the one verify checked: the report gives both values and says to write the receipt (next iteration) and run verify again, after bringing the session checkout's commits and any uncommitted notes in its `brainstorm.md` into the apply worktree for a different head. From step 5 on the flow's own uncommitted files (a receipt, a moved archive, a monitoring fix) may be present and are not checked. Done when all hold, rechecked on every entry; otherwise this is a failed step.
