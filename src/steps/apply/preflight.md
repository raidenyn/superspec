---
id: apply-preflight
type: procedure
---

# Apply pre-flight

The session checkout is the checkout the session started in and committed the planning files on. Superspec's canonical starting state is a user-created feature branch there (e.g., `spec/<change-name>`, `feat/<change-name>`).

0. **Pre-flight — session checkout and change artifacts**:

   a. Before creating any worktree, note the session checkout's path and branch for the receipt (`Session checkout`, `Session branch`). Take the first case that applies:
      - `apply.md` already holds both fields: keep them and carry them into the new receipt.
      - None is recorded and the current checkout is under `.worktrees/` on branch `<change-name>`: record the first entry of `git worktree list --porcelain` and its branch, not the current checkout.
      - Otherwise: record the current checkout and its branch.

   b. Run `git status --porcelain openspec/changes/<name>/` to inspect state.

   c. If it lists anything, untracked or modified, stage and commit all of it, and ONLY this change's directory (do NOT use `git add -A`):

   ```bash
   git add openspec/changes/<name>/
   git commit -m "docs(openspec): scaffold <name> change

   Captures pre-implementation artifacts (brainstorm/proposal/
   specs/tasks/plan) so the implementation worktree starts
   with the change directory already tracked."
   ```

   d. **Branch checks** on the session checkout:
      - **Recommended**: a feature branch (any branch that is not the project's integration branch — typically `main` or `master`).
      - **On the integration branch**: proceed, and say that finalize will create `change/<change-name>`.
      - **Detached HEAD**: warn the user that finalize will use its escape hatch (there is no branch to merge into). Proceed with apply on the detached HEAD; step 1 applies as usual.

When setting up the worktree, follow the [workspace procedure](workspace.md "conditional"). If that file cannot be loaded, stop and report it.
