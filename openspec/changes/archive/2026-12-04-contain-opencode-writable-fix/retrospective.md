# Retrospective: contain-opencode-writable-fix

## Wins
- The trial ran before any recipe text and disproved two assumptions of the plan: `opencode run` waits for background jobs on a normal return, and `claude -p` leaks only after a hard kill. The recipes and specs say what was observed.
- The final whole-branch review found paths where a cleared head stop would have let earlier finalize steps commit or test over the fixer's edits, and where the fixer's own files could be left out of the commit.

## Misses
- The head-review stop and clear paths and a stray-write stop inside a real review were read, not run (`verify.md`).
- A planning review round once ran against unchanged files because a patch script had stopped on an unmatched string.
- The last one-sentence fix after the final review had no separate re-review.

## Plan deviations
- A cleared head stop goes straight to step 9's guard instead of the planned "earlier steps stage only the paths they name".
- The published OpenCode map denies everything first, stricter than the planned task-deny and bash map.
- A stopped head review also records the open findings and the fixer's files in the PR body.

## Skill/workflow compliance
- No git identity was configured; commits set the author per command, as earlier agent commits did.
- One scoped re-review was folded into the final whole-branch review.

## Surprises
- A plugin's worktree-removal tool stays listed under every deny form tried.
- A small model never read a step's instructions and so wrote past a planning stop (`proof/stop-walk.md`).

## Promote candidates
- Guards that live in step instructions depend on the model reading them; a hook or CLI check would not.
- `superspec-setup` should carry this schema text to other repositories.
