---
id: ship-resume
type: procedure
---

# Ship resume

First applying `git worktree list --porcelain` row, named before step 1, its checkout: archive `openspec/changes/archive/YYYY-MM-DD-<change-name>/` = step 6 reached, session; `openspec/changes/<change-name>/finalize.md` PR URL ≠ `pending` = escape receipt by Outcome, session; `openspec/changes/<change-name>/apply.md` step 4 undone = steps 1-4 apply worktree (step 4 tests session too); step 4 done = steps 5-6 session; none fails step 1.

`apply.md` copy whose HEAD contains others; its `Session checkout`/`Worktree`/`Range`. Worktree branch: apply worktree's (`git -C <apply worktree> log --format=%H` lists `Range` last commit; `none`: `apply.md` `Branch`). Integration branch: `gh repo view --json defaultBranchRef --jq .defaultBranchRef.name`; `<owner>/<repo>`: `gh repo view --json nameWithOwner --jq .nameWithOwner`. Open PR: `gh pr view <branch> --json number,state,isDraft,url,autoMergeRequest`, `OPEN` only. Tests: `plan.md`/repo command else `N/A (no test runner)`. Receipt: checkout session, `Branch` feature branch once `finalize.md` here/archived. Ended: `kept-as-is`/`discarded`, `merge-locally` step 6 done, PR `MERGED`/`CLOSED` → stop.

Done when condition holds; recheck entries. Steps 3-11 session (`cd`/`git -C`), stage named paths; before step 4 note calls under "Decided without you" in apply `brainstorm.md` (steps 1-3 too), later session copy step 5 commits. Before any step `Head review stopped`: [head stopped](head-stopped.md "conditional").

1. **Gate**: PASS/PASS_WITH_WARNINGS; tasks `- [x]`; no `finalize.md` here/archived: `git -C <apply worktree> status --porcelain` empty except uncommitted `retrospective.md`/`brainstorm.md`; [checked tree](../../verification/references/checked-tree.md "required") apply worktree (`apply.md` checkout if absent) = `Checked tree`; fail/two-checkout head: [gate](gate.md "conditional").
2. **Worktree**: apply worktree/branch confirmed; missing: [escape](escape.md "conditional"); confirmed or `finalize.md` here/archived.
3. **Feature branch**: session current branch if not integration; integration `git switch change/<change-name>` else `switch -c`; detached: [escape](escape.md "conditional"); never `apply.md`. Receipt: `Branch`, no switch/pull, off fails. Before receipt check remote (`git ls-remote --exit-code --heads origin refs/heads/<feature branch>`); if found `git pull --ff-only origin <feature branch>`; refusal fails; no other upstream.
4. **Merge back**: no `finalize.md`: before test/merge recheck tree; one checkout = `Checked tree`; mismatch/two checkouts: [merge](merge.md "conditional"). Commit changed `brainstorm.md` apply worktree (`docs(openspec): note finalize calls for <change-name>`), outside tree; one checkout nothing.
5. **Receipt**: `finalize.md` per `templates/finalize.md`: Branch feature branch, Base integration branch, Outcome `pr-updated` if open PR else `pr-created`, Final state/PR URL/Archive `pending`, Worktree apply worktree, Orientation `PR body`, baseline status current head (last result there else tests now; fail fails), Next step template; optional [retrospective](retrospective.md "conditional"). Commit both if written/changed (`docs(openspec): finalize receipt for <change-name>`).
6. **Archive**: answer pending specs "Sync now", synced "Archive now" before `openspec-archive-change`; already archived uncommitted skips skill, validate/commit only; else run skill in session. Incomplete tasks/artifacts, sync blocker, failed sync, existing target fail never "proceed". `openspec validate --all --json` all valid; commit `git add -A openspec/changes/<change-name> openspec/changes/archive/<date>-<change-name> openspec/specs` (`docs(openspec): archive <change-name>`), `<date>` prefix; blockers [archive](archive.md "conditional").
7. **Draft PR**: open PR ready: `gh pr ready <n> --undo` before push; [draft](draft.md "required").
8. **Monitor draft** [monitor](monitor.md "required") until ready gate holds.
9. **Head review** [head review entry](../../entrypoints/head-review.md): `Head review: ` line names PR head (`gh pr view <n> --json headRefOid`), or merged/closed/no longer draft.
10. **Ready**: gate holds, step 9 done; `gh pr ready <n>`, confirm `isDraft` false, request review, arm auto-merge.
11. **Monitor to merge** [monitor](monitor.md "required"); gate holds: Review/Auto-merge.
