---
id: ship-archive
type: procedure
---

# Archive

Step 6 runs `openspec-archive-change` for `<change-name>` in the session checkout. Its answers: pending delta specs "Sync now"; already synced "Archive now". Incomplete artifacts or tasks, a sync blocker, a failed sync or an existing archive target are a failed step, never "proceed".

Then `openspec validate --all --json` must report every item valid, and commit with `git add -A openspec/changes/<change-name> openspec/changes/archive/<date>-<change-name> openspec/specs` and `git commit -m "docs(openspec): archive <change-name>"`, where `<date>` is the prefix of the folder the skill created. A change already archived but uncommitted is only validated and committed. Done when `git status --porcelain` on those paths prints nothing and the archive folder is tracked.
