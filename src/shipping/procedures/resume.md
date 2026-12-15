---
id: ship-resume
type: procedure
---

# Ship resume

First applicable `git worktree list --porcelain` row; name it before step 1:

| Found | Stage | Checkout |
|---|---|---|
| `openspec/changes/archive/YYYY-MM-DD-<change-name>/` | step 6 reached | session |
| `openspec/changes/<change-name>/finalize.md` with PR URL not `pending` | escape receipt: resume by Outcome | session |
| `openspec/changes/<change-name>/apply.md`, step 4 not done | steps 1 to 4 | apply worktree; step 4 tests session too |
| same, step 4 done | steps 5 and 6 | session |

None fails step 1. See [ship terms](../references/terms.md "required"). Before any step, if the open PR body holds `Head review stopped`, follow the [head stopped procedure](head-stopped.md "conditional").


1. **Gate**: PASS or PASS_WITH_WARNINGS; tasks all `- [x]`; while no `finalize.md` exists here or archived, `git -C <apply worktree> status --porcelain` empty except uncommitted `retrospective.md` or `brainstorm.md`; the [checked tree](../../verification/references/checked-tree.md "required") in the apply worktree (the `apply.md` checkout when absent) equals `Checked tree`. Done when all hold, rechecked every entry; failure or two checkouts' head rule: [gate procedure](gate.md "conditional").
2. **Worktree**: confirm apply worktree and branch; missing: [escape](escape.md "conditional"). Done when confirmed or `finalize.md` exists here or archived; recheck every entry.
3. **Feature branch**: session on it; if creating, switching, pulling or on detached HEAD, follow the [branch procedure](branch.md "conditional"). Never from `apply.md`; once `finalize.md` exists it is its `Branch` with no switch/pull and off it fails. Done when on it.
4. **Merge back**: while no `finalize.md` exists, before any test/merge recheck the tree: one checkout equals `Checked tree`; mismatch or two checkouts: [merge procedure](merge.md "conditional"). Commit changed `brainstorm.md` in apply worktree (`docs(openspec): note finalize calls for <change-name>`), outside the tree; one checkout has nothing to merge. Done when `finalize.md` exists or tree/merge rules hold.
5. **Receipt**: write `finalize.md` per `templates/finalize.md`: Outcome `pr-updated` if open PR else `pr-created`, Final state/PR URL/Archive `pending`, Worktree apply worktree, Orientation `PR body`, baseline status last result or tests now (failure fails), Next step the template's line; optionally after [retrospective](retrospective.md "conditional"). Commit with `retrospective.md` if written and `brainstorm.md` if changed: `docs(openspec): finalize receipt for <change-name>`. Done when here or archived.
6. **Archive**: run `openspec-archive-change` in session; `openspec validate --all --json` all valid; commit `git add -A openspec/changes/<change-name> openspec/changes/archive/<date>-<change-name> openspec/specs` (`docs(openspec): archive <change-name>`). Done when those paths are clean and archive tracked; blockers or existing target: [archive procedure](archive.md "conditional").
7. **Draft PR**: push by Push; follow the [draft procedure](draft.md "required").
8. **Monitor the draft** by [monitor](monitor.md "required") until the ready gate holds. Done when merged, closed or no longer a draft.
9. **Head review**: follow the [head review entry](../../entrypoints/head-review.md). Done when a line starting `Head review: ` names the PR current head (`gh pr view <n> --json headRefOid`), or merged, closed or no longer a draft.
10. **Ready**: with ready gate holding and step 9 done, `gh pr ready <n>`, confirm `isDraft` false, request review, arm auto-merge. Done when merged, closed or no longer a draft.
11. **Monitor to merge** by [monitor](monitor.md "required"); whenever the gate holds apply Review and Auto-merge. Done when merged or closed.
