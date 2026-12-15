---
id: finalize-instruction
type: instruction
---

{{include:step-entry}}

After archive (step 6) reread `finalize` in `openspec/schemas/superspec/schema.yaml`; the change stops resolving. Every entry locates, resumes first unfinished step. Follow [ship resume](../../shipping/procedures/resume.md "required"); missing file stops.


Environment: no `git worktree remove`/`git branch -d`; never checkout/pull/merge integration branch except escape merge-locally on owner answer. Stops: verify iteration limit, PR merged/closed, policy ask/stop; failed step names step, why, PR URL, report.

Borrowed logic: step 4 test/merge/test pattern from superpowers:finishing-a-development-branch (Step 5, Option 1); port meaningful upstream changes and update the hash. Upstream: `https://github.com/obra/superpowers/blob/main/skills/finishing-a-development-branch/SKILL.md` (commit `f2cbfbefebbfef77321e4c9abc9e949826bea9d7`).
