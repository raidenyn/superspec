---
id: ship-terms
type: reference
---

# Ship terms

`apply.md` is the copy whose checkout HEAD contains the other copies'; its `Session checkout`, `Worktree` and `Range` are the flow's. Worktree branch: the apply worktree's current branch, confirmed when `git -C <apply worktree> log --format=%H` lists `Range`'s last commit (with `Range` `none`, when it is `apply.md`'s `Branch`). Integration branch: `gh repo view --json defaultBranchRef --jq .defaultBranchRef.name`. `<owner>/<repo>`: `gh repo view --json nameWithOwner --jq .nameWithOwner`. Open PR of a branch: `gh pr view <branch> --json number,state,isDraft,url,autoMergeRequest`, counted only when `state` is `OPEN`. Tests: the project's test command from `plan.md` or the repository; with none record `N/A (no test runner)`. Receipt: once `finalize.md` exists here or archived, its checkout is the session checkout and its `Branch` is the feature branch. Ended: Outcome `kept-as-is` or `discarded`, `merge-locally` with step 6 done, or a recorded PR whose `state` is `MERGED` or `CLOSED`: report and stop.

Run steps 3-11 in session (`cd` there for `openspec` and `gh`, or `git -C`); stage only the paths a step names. Before step 4 is done, note calls under "Decided without you" in the apply worktree's `brainstorm.md` (steps 1 to 3 included); later in the session copy step 5 commits.
