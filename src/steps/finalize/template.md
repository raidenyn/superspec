---
id: finalize.md
type: template
---

# Finalize

Times: `git log --follow --format=%cI -- <file>`.

**Change**: `<change-name>`
**Outcome**: `merge-locally` | `pr-created` | `pr-updated` | `kept-as-is` | `discarded`

## Branch state
- **Branch**: `<branch-name>`
- **Base branch**: `<main / master / etc.>`
- **Final state**: `pending` | `merged` | `pr-open` | `pr-updated` | `kept-open` | `discarded`
- **PR URL**: `<https://github.com/.../pull/N>` | `pending` | `N/A` (non-PR outcomes)
- **Archive**: `pending` | `<openspec/changes/archive/YYYY-MM-DD-change-name/>, specs synced: <yes / no>` | `N/A` (`kept-as-is`, `discarded`); `merge-locally` stays `pending`

## Workspace
- **Worktree**: `<apply worktree path or N/A>`

## Orientation
- **Orientation**: `PR body` | `N/A (no PR)`

## Tests
- **Baseline status at finish**: `passing` | `N/A (no test runner)`

## Next step
- `merge-locally`: step 6, integration branch.
- `pr-created`/`pr-updated`: step 6; later resumes.
- `kept-as-is`: ended; branch/worktree kept.
- `discarded`: ended; dir may go.
