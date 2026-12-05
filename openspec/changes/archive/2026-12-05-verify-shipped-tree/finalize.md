# Finalize Receipt

> Receipt of the finalize ship flow or its escape hatch. After the draft pull
> request is created, it is updated once, at its archived path, with the PR URL,
> final state and archive.
> Its times are those of the commits that changed it (`git log --follow --format=%cI -- <file>`).

**Change**: `verify-shipped-tree`
**Outcome**: `pr-created`

---

## Branch state

- **Branch**: `feat/openspec-ff-issue-10`
- **Base branch**: `main`
- **Final state**: `pr-open`
- **PR URL**: `https://github.com/raidenyn/superspec/pull/11`
- **Archive**: `openspec/changes/archive/2026-12-05-verify-shipped-tree/`, specs synced: yes

---

## Workspace

- **Worktree**: `/home/dev/.t3/worktrees/superspec/t3-198af14a-44eb44a6dd11a692`

---

## Orientation

- **Orientation**: `PR body`

---

## Tests

- **Baseline status at finish**: `passing` (`openspec validate --all`: 4 passed, 0 failed; `uvx pre-commit run --all-files`: all hooks passed)

---

## Next step

Continue the ship flow at step 6 (archive); on a later entry, at the first step not done.
