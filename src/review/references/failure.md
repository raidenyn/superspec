---
id: failure
type: reference
---

# Failed rounds

This reference says what a failed round is and the reasons a failed-round listing carries. The Review round procedure owns what a failed round does: the retry, the fallback and the stop.

## What fails a round

A round has failed when the session host's in-session subagent tool call fails, when the child's last non-empty output line, ignoring Markdown emphasis, backticks and colour codes, is not the verdict, or when the tool cannot start a child on the chosen reviewer's model and effort (or the session's model when the reviewer is the session's own). A failed round gives no findings even when its output holds some. A call killed by the host's time limit is not a failed round; it is rerun once as the round's retry, and if it is killed again the round has failed. A writable fix is judged by its call alone: it fails when the call fails or cannot start.

## Reasons

The reason in a failed-round listing is one of:

- `error: <line>` — the tool call failed; `<line>` is the first line of the tool error or of the output starting with `Error`, colour codes removed, else the first non-empty line;
- `timeout` — the host's time limit killed the call and its retry;
- `no verdict` — the call returned without a filled-in `Verdict:` line last;
- `cannot start` — the tool cannot start a child on the chosen model and effort.

## Waiting

Run the reviewer in the foreground where the host's tool can, and wait for the child's final message.
