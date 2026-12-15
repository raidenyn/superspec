---
id: ship-branch
type: procedure
---

# Feature branch

Step 3 puts the session checkout on the feature branch unless `finalize.md` exists here or archived, in which case the feature branch is the receipt's `Branch`: do no switch or pull, and not being on it is a failed step.

On the integration branch, run `git switch change/<change-name>` if that branch exists, else `git switch -c change/<change-name>`. A detached HEAD takes the [escape procedure](escape.md "conditional"). Never take the feature branch from `apply.md`. Before the receipt, when `git ls-remote --exit-code --heads origin refs/heads/<feature branch>` finds the feature branch on the remote, run `git pull --ff-only origin <feature branch>`; a refusal is a failed step. Never pull any other upstream the branch may track. Done when the session checkout is on the feature branch.
