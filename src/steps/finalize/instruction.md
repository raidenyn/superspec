---
id: finalize-instruction
type: instruction
---

{{include:step-entry}}

This is the ship flow: it carries a verified change to a merged pull request. After the archive (step 6) this change no longer resolves: reread `finalize` in `openspec/schemas/superspec/schema.yaml`. On every entry locate the change files and resume at the first step not done; each step says when it is done. Follow the [ship resume entry](../../entrypoints/ship-resume.md): it owns locating, the terms and the steps below in order, and delegates branch details to the shipping procedures. If a required file cannot be loaded, stop and report it.

Steps in order: 1 Gate, 2 Worktree, 3 Feature branch, 4 Merge back, 5 Receipt, 6 Archive, 7 Draft pull request, 8 Monitor the draft, 9 Head review, 10 Ready, 11 Monitor to merge. A `merge-locally` receipt resumes as the escape hatch says.

The environment owns worktrees, branches and the local integration branch: run no `git worktree remove` and no `git branch -d`, and never check out, pull or merge into the local integration branch, except the escape hatch's merge locally on the owner's answer.

Stops: the verify iteration limit, the PR merged or closed, or where the policy says ask or stop. A failed step stops the flow; the report names the step and why, the PR URL and whatever a step says to report.

Borrowed logic: step 4's test, merge, test pattern is adapted from superpowers:finishing-a-development-branch (Step 5, Option 1). When upstream changes it meaningfully, port the change and update the hash. Upstream URL: `https://github.com/obra/superpowers/blob/main/skills/finishing-a-development-branch/SKILL.md` Commit at time of port: f2cbfbefebbfef77321e4c9abc9e949826bea9d7
