# Retrospective

## Wins
- The trial of a failing reviewer (`reviewer-failure-trial.md`) changed the rule: Claude Code prints its
  error on stdout with no `Error` line, OpenCode on stderr with colour codes.
- The whole-change review of the plan (5 Opus rounds) and the task reviews found real gaps before the
  ship flow: a timeout loop, a policy with no row for OpenCode effort, a capture snippet that lost its
  exit status, and a listing that could go uncommitted.

## Misses
- Several fixes introduced new defects (the `bash -c` note broke on the snippet's quotes), caught only by
  a re-review.
- The plan stated a wrong Claude Code background timeout default (10 minutes; it is 30).

## Plan deviations
- The `<line>` rule was refined after the trial; the controller edited two artifacts and one doc line
  itself, recorded as rulings.

## Skill/workflow compliance
- Task 4's task review was folded into the final whole-branch review.

## Surprises
- A tool timeout and a provider failure look the same to an agent without an explicit rule.

## Promote candidates
- Trial a command's output shape before writing a rule that parses it.
