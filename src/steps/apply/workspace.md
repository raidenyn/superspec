---
id: apply-workspace
type: procedure
---

# Apply workspace

1. **Workspace**: Use the Skill tool to invoke **superpowers:using-git-worktrees** to create an isolated git worktree for this change. Overrides:
   - Consent to create it is given.
   - Create it at `.worktrees/<change-name>/` on branch `<change-name>` with `git worktree add`, not a native worktree tool, so path and branch match. A session already running in its own worktree stays there and creates no second one.
   - A failing test baseline goes to the decision policy.
