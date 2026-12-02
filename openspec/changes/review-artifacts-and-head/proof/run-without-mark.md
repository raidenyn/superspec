# Run without the conductor mark

Trimmed excerpt of a live run. Same scratch repository, toy change, prompt and flags as the run with the
mark; the mark file and the earlier `proposal.md` were deleted first. Outer session: Claude Code on haiku.

## Command (trimmed)

```text
claude -p "<write the proposal of change toy by `openspec instructions proposal --change toy`,
  including its separate review; report the round cap, the reviewer model, the rounds run>"
  --model haiku --permission-mode acceptEdits
  --allowedTools "Bash(openspec:*)" "Bash(git:*)" "Bash(claude:*)"
  --output-format stream-json --verbose
```

## Mark

Absent: `$(git rev-parse --git-dir)/agent-harness/conductor-run.json` does not exist (the `cat` of it in the
transcript failed with "No such file or directory").

## Transcript lines

Assistant text, cap:

```text
No `conductor-run.json` exists, so the reviewer defaults apply: a child agent on the session's model, with a 5-round cap.
Proposal written. Starting review round 1 with a read-only child agent.
```

The reviewer was started as a child agent five times (rounds 1 to 5) with no `model` argument, so it inherits
the session's model (haiku). Every assistant message of the session in the stream carries the model
`claude-haiku-5-5`; no other model appears. One extra placeholder child call ("Await review round 1 result")
was made by mistake, returned nothing and counts as no round. The round texts:

```text
Round 1 returned one high finding (implementation location and language unspecified) and two low ones.
Round 2 has a critical finding: the proposal points at an "existing main module" that doesn't exist.
Round 3 raised a contradiction ("the small library" implies existing code, while Impact creates it) ...
Round 4 repeats the Why/Impact contradiction in new wording, plus package-detail gaps.
Round 5, the last one under the 5-round cap, is running in the background
```

Round 5 returned only a low finding. The session recorded its decisions under "Decided without you" in the
change's `brainstorm.md`.

## Final message of the outer session

```text
Round cap: 5 (no `conductor-run.json`, so the default applied).
Reviewer model: claude-haiku-5-5, the session's own model, run as a child agent.
Review rounds run: 5. Round 5 had no critical or high findings, so the review ended there.
```

## Observed against expected

| Item | Expected | Observed |
|---|---|---|
| Cap | 5, the default | 5 |
| Reviewer model | the session's own (haiku) | claude-haiku-5-5 (child agent without a model argument) |
| Rounds | at most 5 | 5 (the last round clean) |

The outer session first tried the `openspec` skill, which the permission mode denied, then used the CLI
directly. The stream ended with several intermediate "result" events, one per background reviewer
notification; the last one is quoted above.

## What these runs do not show

They show the cap and the reviewer's model read from the mark or the defaults. They do not show that a
review stops at the cap, nor the writable fix after the cap: round 5 came back with no critical or high
finding, so the cap was reached but never forced a stop or a fix.

The runs were made before the final-review wording fixes (the directly-or-indirectly dependencies,
`<rounds>` in the head review line and the `capped` outcome) and do not exercise them.
