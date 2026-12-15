---
id: verify-checks
type: procedure
---

# Verification checks

The verify step MUST perform the following checks and record results in `verify.md` using the template:

1. **Structural validation**: Run `openspec validate --all --json` at the apply worktree's top level and confirm every item returns `"valid": true`. Record the summary of this run. If any item fails, record the issues: the Overall Decision is FAIL and the apply loop fixes them.

2. **Task completion**: Confirm every checkbox in `tasks.md` is `- [x]`. For any `- [ ]` remaining, document the reason (e.g. manual / out-of-scope / blocked). Unchecked tasks block finalize.

3. **Delta spec sync state**: For each directory under `openspec/changes/<name>/specs/`, compare against the corresponding `openspec/specs/<capability>/spec.md` and record one of:
   - ✓ Already synced
   - ✗ Needs sync (list the capabilities)
   - N/A (no delta specs produced)

4. **Design/specs coherence**: Spot-check that `design.md` decisions reference or align with the requirements listed in `specs/`. Record any drift as a warning (non-blocking).

5. **Implementation signal**: Confirm all code changes are committed (no unstaged files in the worktree). This change's `apply.md`, `verify.md`, `tasks.md` and `brainstorm.md` are exempt: they are committed after `verify.md` is written. Cite the commit range if known.

After writing `verify.md`, commit `verify.md`, `apply.md`, `tasks.md` and, when it changed, `brainstorm.md` in the worktree. No code file is committed; verify commits no code.

If the `openspec-verify-change` skill is unavailable, fall back to running the five checks manually after the record and recording the results in `verify.md`.
