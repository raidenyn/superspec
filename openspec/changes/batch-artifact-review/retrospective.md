# Retrospective

## Wins
- Per-task and whole-branch reviews found real gaps before shipping: an unreviewed `plan.md` after a
  late switch, a bad `batch` entry that skipped reviews, and half-made switches.
- The live toy run showed the one-edit switch was not followed, which led to a rule fix.

## Misses
- `main` moved during apply (#5, #6) and rewrote the rule this change relocates; it was only seen at
  ship time. Fetch and compare before apply and before verify.

## Plan deviations
- Rule wording grew beyond the plan (review fixes, Review guard first step, the port of main).
- A sixth task group was added for the merge.

## Skill/workflow compliance
- Subagent-driven development with Opus reviewers; verify run twice (iteration 2 after the merge).

## Surprises
- The Review guard became the most complex part: every interruption point needed its own state.

## Promote candidates
- Check `origin/<base>` at the start of apply.
