# Trial: how a failed reviewer shows

Run on 2026-12-03 on Linux, in an empty scratch directory outside the repository, with stdin from
`/dev/null` and `timeout` around each command (none was hit).

- Claude Code: `2.1.332 (Claude Code)`
- OpenCode: `opencode v2.4.3`, provider `ollama-cloud`

Each separate-stream run used `>out.txt 2>err.txt`; each combined run was a second run with `2>&1`.
Local account notices are shortened to `<...>`.

The verdict check removes `*`, `_` and backticks from the last non-empty line, then runs `grep -E` with the
pattern below. (After this trial the rule added removal of colour codes too.)

```text
^[[:space:]]*([-*>][[:space:]]*)?Verdict: [0-9]+ critical, [0-9]+ high, [0-9]+ low\.?[[:space:]]*$
```

`$PROMPT` below is `Say hi, then end with the line: Verdict: 0 critical, 0 high, 0 low`.

## Summary

| Host | Model | Exit | Error or answer on | First non-empty stdout line | First non-empty stderr line | Combined last line is the verdict |
|---|---|---|---|---|---|---|
| Claude Code | invalid | 1 | error on stdout; diagnostics on stderr | `There's an issue with the selected model (claude-no-such-model). ...` | `Claude Code doesn't recognize the model "claude-no-such-model", ...` | no |
| Claude Code | valid | 0 | answer on stdout; warnings on stderr | a greeting | `Warning: <...>` | yes |
| OpenCode | invalid | 1 | error on stderr; stdout empty | none | `Error: Model unavailable: ollama-cloud/no-such-model`, with colour codes | no |
| OpenCode | valid | 0 | answer on stdout; header on stderr | a greeting | a colour-reset code only; then `> probe-reviewer · <model>` | yes |

## Claude Code, invalid model

```bash
claude -p "$PROMPT" --model claude-no-such-model --effort low --permission-mode plan
```

Exit 1, in both the separate and the combined run.

stdout (whole):

```text
There's an issue with the selected model (claude-no-such-model). It may not exist or you may not have access to it.
```

stderr:

```text
Claude Code doesn't recognize the model "claude-no-such-model", so it assumes a context window of 1m tokens. ...
Warning: <sign-in expiry notice>
Warning: <connector policy notice>
[claude-code:unrecognized_model] {"model":"claude-no-such-model","query_source":"sdk"}
```

In the combined run the stderr lines came first and the stdout error last. No line starts with `Error`.

## Claude Code, valid model

The same command with `--model claude-haiku-5-5`. Exit 0 in both runs. stdout held the answer, which
mentioned plan mode, and ended with `Verdict: 0 critical, 0 high, 0 low`. stderr held only the two
`Warning:` notices. In the combined run the warnings came first (their order differed between runs) and
the last non-empty line was the verdict: **match**.

## Claude Code, one real review round

Two runs (one with separate streams, one with `2>&1`) on copies of this change's `proposal.md` and
`brainstorm.md`, with the session's model:

```bash
claude -p "$REVIEW_PROMPT" --model claude-sonnet-5-5 --effort medium --permission-mode plan
```

`$REVIEW_PROMPT`:

```text
Review the artifact proposal.md in the current directory, with brainstorm.md (the artifact it depends on). Can the change be implemented correctly from these files alone in a fresh session? Return findings classed critical, high or low (Superpowers' code reviewer's Critical, Important and Minor).
End your final message with the line: Verdict: <n> critical, <n> high, <n> low
```

| Run | Exit | Last non-empty line | Matches |
|---|---|---|---|
| separate (stdout) | 0 | `Verdict: 0 critical, 3 high, 6 low` | yes |
| combined | 0 | `Verdict: 0 critical, 2 high, 9 low` | yes |

Plan mode did not push anything after the verdict, so the block's request needs no strengthening.

## OpenCode

```bash
OPENCODE_CONFIG_CONTENT='{"agent":{"probe-reviewer":{"mode":"primary","permission":{"edit":"deny","bash":"deny"}}}}' \
  opencode run --standalone --agent probe-reviewer -m ollama-cloud/<model>#low "$PROMPT"
```

Invalid model (`no-such-model`): exit 1 in both runs, stdout empty, stderr one line (`ESC` stands for
the escape byte, written although stderr was redirected to a file):

```text
ESC[91mESC[1mError: ESC[0mModel unavailable: ollama-cloud/no-such-model
```

Valid models (`gpt-oss:20b` and `glm-5.3-flash`): exit 0 in all four runs. stdout held the answer,
ending with `Verdict: 0 critical, 0 high, 0 low`. stderr held a colour-reset code and the header
`> probe-reviewer · <model>`. In the combined runs the header came first and the last non-empty line was
the verdict: **match** for both models.

## Outcome

- Both hosts exit non-zero for an invalid model, and neither appends stderr after a good answer. The
  rule "last non-empty line of stdout and stderr together" holds, and design Context, Decisions 2 and 8
  and the spec need no change.
- The stream of the error differs: stdout on Claude Code, stderr on OpenCode.
- `<line>` in the listing's `exit <code>: <line>`: OpenCode's error line begins with colour codes, so it
  starts with `Error` only once they are removed. Claude Code's output had no `Error` line, so the first
  non-empty line of the combined output is a stderr diagnostic or warning, not the error on stdout.
- Not trialled: a provider error from a model that exists (quota, auth). Its exit status and stream:
  cannot confirm.
