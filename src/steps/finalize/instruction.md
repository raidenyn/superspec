---
id: finalize-instruction
type: instruction
---

{{include:step-entry}}

After archive (step 6) change stops resolving: reread `finalize` in `openspec/schemas/superspec/schema.yaml`. Every entry locates, resumes first step not done. Follow [ship resume](../../shipping/procedures/resume.md "required"); missing file stops. `merge-locally` resumes via escape hatch.

Steps: 1 Gate, 2 Worktree, 3 Feature branch, 4 Merge back, 5 Receipt, 6 Archive, 7 Draft PR, 8 Monitor draft, 9 Head review, 10 Ready, 11 Monitor to merge.

Environment: no `git worktree remove`/`git branch -d`; never checkout/pull/merge local integration branch except escape merge-locally on owner answer. Stops: verify iteration limit, PR merged/closed, policy ask/stop; failed step names step, why, PR URL, step report.

Borrowed logic: step 4 test/merge/test pattern adapted from superpowers:finishing-a-development-branch (Step 5, Option 1); port upstream meaningful changes and update the hash. Upstream URL: `https://github.com/obra/superpowers/blob/main/skills/finishing-a-development-branch/SKILL.md` Commit at time of port: `f2cbfbefebbfef77321e4c9abc9e949826bea9d7`
