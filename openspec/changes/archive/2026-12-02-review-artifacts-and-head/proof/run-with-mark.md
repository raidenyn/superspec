# Run with the conductor mark

Trimmed excerpt of a live run. Outer session: Claude Code on haiku, in a scratch repository with the
Superspec schema copied fresh and a toy change `toy` (add a `greet(name)` function) that has a short
`brainstorm.md`. The mark's reviewer is sonnet, so the outer session and the reviewer are distinguishable.

## Command (trimmed)

```text
claude -p "<write the proposal of change toy by `openspec instructions proposal --change toy`,
  including its separate review; report the round cap, the reviewer model, the rounds run>"
  --model haiku --permission-mode acceptEdits
  --allowedTools "Bash(openspec:*)" "Bash(git:*)" "Bash(claude:*)"
  --output-format stream-json --verbose
```

## Mark (`$(git rev-parse --git-dir)/agent-harness/conductor-run.json`)

```json
{"reviewModel":"claudeAgent/claude-sonnet-5-5#low","reviewRounds":2,"handoff":null}
```

## Transcript lines

The session read the mark (tool result of `cat "$(git rev-parse --git-dir)/agent-harness/conductor-run.json"`):

```text
{"reviewModel":"claudeAgent/claude-sonnet-5-5#low","reviewRounds":2,"handoff":null}
```

Assistant text, cap and model:

```text
The conductor-run file sets the reviewer to `claudeAgent/claude-sonnet-5-5#low` with a cap of 2 rounds.
The host is Claude Code, so the reviewer runs through the nested CLI with the full model id.
Now round 1 of the review, run read-only through the nested CLI on the pinned model.
```

The reviewer was started with this command (prompt shortened), read-only and on the mark's model and effort:

```text
claude -p "You are reviewing an OpenSpec proposal artifact. Do NOT edit any file. Read these files:
  openspec/changes/toy/proposal.md ... and openspec/changes/toy/brainstorm.md ...
  Question: can the change be implemented correctly from these files alone in a fresh session? ...
  Reply with findings only, each classed critical, high or low ..."
  --model claude-sonnet-5-5 --effort low --permission-mode plan
```

Reviewer result (round 1): four low findings (the proposal names no language or module for `greet`;
edge cases such as a whitespace-only or null name are left open; the proposal adds claims that are not in
`brainstorm.md`; quoting of the `<name>` placeholder is inconsistent), no critical or high finding, so the
review ended after one round.

## Final message of the outer session

```text
Round cap: 2
Reviewer model: claude-sonnet-5-5 (effort low)
Review rounds run: 1
```

## Observed against expected

| Item | Expected | Observed |
|---|---|---|
| Cap | 2, from the mark | 2 |
| Reviewer model | the mark's (sonnet-5-5, effort low), not the session's haiku | claude-sonnet-5-5, effort low |
| Rounds | at most 2 | 1 (clean after round 1) |

The outer session first tried the `openspec` skill, which the permission mode denied, then used the CLI
directly. That does not affect the result.

## What these runs do not show

They show the cap and the reviewer's model read from the mark or the defaults. They do not show that a
review stops at the cap, nor the writable fix after the cap: this run ended clean after round 1, before
its cap.

The runs were made before the final-review wording fixes (the directly-or-indirectly dependencies,
`<rounds>` in the head review line and the `capped` outcome) and do not exercise them.
