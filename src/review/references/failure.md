---
id: failure
type: reference
---

# Failed rounds

This reference says how a failed round shows and how to run the reviewer so it can be seen. The Review round procedure owns what a failed round does: the retry, the fallback and the stop.

## Observation

Trialled on 2026-12-03 on Linux with Claude Code 2.1.332 and OpenCode v2.4.3 (provider `ollama-cloud`):

| Host | Model | Exit | stdout | stderr |
|---|---|---|---|---|
| Claude Code | invalid | 1 | the error (no line starts `Error`) | diagnostics and warnings |
| Claude Code | valid | 0 | the answer | warnings only |
| OpenCode | invalid | 1 | empty | `Error: Model unavailable: …`, with colour codes |
| OpenCode | valid | 0 | the answer | a colour-reset code and a header line |

With both valid models the last non-empty line of the combined output was the verdict. A provider error from a model that exists (quota, auth): cannot confirm, on both hosts. The evidence is in `openspec/changes/archive/2026-12-03-review-model-unavailable/reviewer-failure-trial.md`.

## Exit status and verdict

Check the exit status of the reviewer command itself. Run any pipe with `set -o pipefail` or read `${PIPESTATUS[0]}`, and never judge by the exit status of a filter (`tee`, `grep`). Read the `Verdict:` line from the full output, stderr included; extracted findings never make a failed round clean. A writable fix is judged by its exit status alone.

## Capture

Keep the combined output, for the verdict, and stdout on its own, for the error line; a single `2>&1` capture loses the second. In bash (from a non-bash host shell such as zsh or sh, feed the snippet through `bash <<'EOF'` because it has quotes of its own), with the capture files outside the worktree:

```bash
d=$(mktemp -d)
: >"$d/all"
<reviewer command> </dev/null 2>>"$d/all" | tee "$d/out" >>"$d/all"
code=${PIPESTATUS[0]}
printf 'dir=%s code=%s\n' "$d" "$code"
exit "$code"
```

The last two lines print `dir=<path> code=<status>` and end the call with the reviewer's exit status; shell variables do not outlive the call, so read `all` and `out` from the printed directory. `all` is the combined output and `out` is stdout. The order of lines across the two streams is approximate: stdout goes through the pipe, so it arrives no earlier than written, which keeps a final verdict last. Read `PIPESTATUS` in the same shell call as the pipe, right after it; with Claude Code's `run_in_background`, the whole snippet is one Bash command.

## Timeout and fallback

Run each reviewer command, the writable fix included, with the host's longest timeout set explicitly, in the background where the host allows, and wait for it to exit. A command killed by the calling tool's timeout is not a model failure. Claude Code: Bash with `run_in_background: true` and `timeout: 7200000`, since the background default is shorter, 30 minutes (from the Bash tool description, Claude Code 2.1.332; not trialled). OpenCode: cannot confirm. The fallback child is started by the session host's own recipe, whatever the cell's instance.
