---
id: apply-receipt-step
type: procedure
---

# Apply receipt

Write `apply.md` per `templates/apply.md`. If a previous `apply.md` exists in the change directory, read its `Iteration:` field and increment by one; otherwise set iteration to `1`. Overwrite the file with current state: worktree path, branch, `Session checkout` and `Session branch` (step 0), commit range, tasks completed X of Y, remaining tasks, and executor identity. The receipt is the artifact that satisfies the DAG so `verify` becomes reachable.
