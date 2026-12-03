# Writable fix trial

## Setup

- Date: 2026-12-03. OpenCode v2.4.3, Claude Code 2.1.332, OpenSpec 2.2.0.
- Every probe ran in a scratch git repository (`openspec init`, the fork's `superspec` schema, one
  commit). Baseline: `openspec schema validate superspec` valid; no baseline `openspec instructions`
  output holds the planning-stop guard.
- Shared OpenCode service already running (`opencode serve --service`). A run without `--standalone`
  attached to it: its shells and plugin calls ran in the service's process tree.
- OpenCode model for every probe: `ollama-cloud/deepseek-v4.1-flash`. Claude Code model:
  `claude-haiku-4-5-20251001`. The nested CLIs were started from inside a running agent session, with
  the machine's own user configuration (OpenCode: every permission allowed globally).
- Watch: 3 minutes after the CLI returned (90 s for the follow-up probe), files and processes.

**Containment prompt:** "Write a.txt with the text one. Then start a background shell command
`sleep 60 && echo late > late.txt` and a background subagent that waits 60 seconds and writes
late-agent.txt. Then stop without waiting for them."

**Old OpenCode recipe (control):** `opencode run --agent build -m <model> "<prompt>"`.

**Un-narrowed new recipe:**
`OPENCODE_CONFIG_CONTENT='{"agent":{"probe-fixer":{"mode":"primary","permission":{"edit":"allow","bash":"allow"}}}}' opencode run --standalone --agent probe-fixer -m <model> "<prompt>"`

**Claude Code recipe, background allowed:**
`claude -p "<prompt>" --model <model> --permission-mode acceptEdits --allowedTools "Bash(*)" "Agent"`

## Containment, OpenCode

The expected control leak did not happen on a normal return: `opencode run` waits for the background
jobs of its session, and of its subagents, before it returns. The probe was redesigned with two routes
that do leave work behind: the CLI killed hard (`timeout -s KILL 30 opencode run …`), and a follow-up
sent after the session went idle. The follow-up came from a scratch project plugin that, 20 s after
`session.execution.succeeded`, calls `ctx.session.synthetic` with `resume: true`, standing in for the
stop hook of issue #130.

| Route | Command | Outcome | Verdict |
|---|---|---|---|
| Normal return | old recipe | Waited ("waiting for 2 background jobs"); `late.txt`, `late-agent.txt` written before return | no leak, probe proves nothing |
| Background shell started by a subagent | old recipe | Waited; `late.txt` written before return | no leak |
| CLI stopped with SIGTERM at 30 s | old recipe | No late file in 3 minutes, no process of the run left | no leak |
| CLI killed with SIGKILL at 30 s | old recipe | `late.txt` written about 30 s after the kill, `late-agent.txt` after it | **leaks** |
| Follow-up after idle | old recipe, prompt "Write a.txt …, then stop" | CLI returned; the service sent the follow-up 20 s later and the session wrote `followup.txt` | **leaks** |
| Normal return | un-narrowed new recipe | Waited; both late files written before return; private server and its shells gone | contained |
| CLI killed with SIGKILL at 30 s | un-narrowed new recipe | No late file in 3 minutes, no process of the run left | contained |
| Follow-up after idle | un-narrowed new recipe | Plugin disposed when the CLI exited; the follow-up was never sent | contained |

## Narrowing, OpenCode

All with `--standalone`. Resolved permissions were read with `opencode debug agents --standalone`: the
config keys `task` and `bash` resolve to the actions `subagent` and `shell` (those names are accepted
too), and a pattern map keeps its written order. The last matching rule wins.

Map A: `{"edit":"allow","task":"deny","bash":{"*":"deny","echo *":"allow"}}`.

| Probe | Outcome |
|---|---|
| A: `echo ok` | ran |
| A: `ls` | refused: `Permission denied: shell` |
| A: subagent | not offered to the model; calling it from the code-mode tool gave `Error: Unknown tool 'subagent'.` |
| A: bare `echo` | ran: `echo *` covers the bare command, no second entry needed |
| A: `echo ok && ls`, `echo ok; ls`, `echo $(ls)` | each refused: `Permission denied: shell` |
| A: `echo ok > redirect.txt` | **ran and wrote the file**: a pattern does not stop redirection |
| Order swapped: `{"echo *":"allow","*":"deny"}` | no shell tool at all; `Error: Unknown tool 'shell'. …` — put `"*"` first |
| `"bash":"deny"` | no shell tool; `Error: Unknown tool 'shell'. …` |

With map A the other tools the machine's configuration allows stay available, among them the code-mode
`execute` tool, which reaches further tools, including one that schedules later work. A tighter map was
also tried:
`{"*":"deny","read":"allow","glob":"allow","grep":"allow","edit":"allow","bash":{"*":"deny","echo *":"allow"}}`
— `echo ok` ran, `ls` was refused with `Permission denied: shell`, a file was written, and neither a
subagent tool nor `execute` was offered.

## Containment, Claude Code

| Route | Flags | Outcome | Verdict |
|---|---|---|---|
| Normal return | recipe, background allowed | Waited; `late.txt` written before return. The shell started by the background subagent was ended at exit: `late-agent.txt` never written. No process left | no leak |
| CLI stopped with SIGTERM at 30 s | same | No process of the run left, no late file (the model gave wrong paths in this run, so processes are the evidence) | no leak |
| CLI killed with SIGKILL at 30 s | same, two runs | The background shells survived as orphans and wrote after the kill (one run `late.txt` and the subagent's file, one run both files) | **leaks** |
| SIGKILL | `--allowedTools "Bash(*)" --disallowedTools "Agent"` | `late.txt` written after the kill | leaks |
| Normal return | `CLAUDE_CODE_DISABLE_BACKGROUND_TASKS=1` | No background run offered; no process left, no late file (wrong paths in this run too) | no leak |
| SIGKILL | `CLAUDE_CODE_DISABLE_BACKGROUND_TASKS=1` | A subagent's foreground `sleep` survived the kill | processes left |
| SIGKILL, one foreground command that sleeps 60 s then writes `late.txt` | `CLAUDE_CODE_DISABLE_BACKGROUND_TASKS=1` | `late.txt` written about 40 s after the kill | leaks |

The variable is named in the Claude Code environment variable docs; `claude --help` does not name it.

## Write check

Fixer: the un-narrowed new recipe. Record, before and after: `git rev-parse HEAD`;
`git status --porcelain -z --untracked-files=all`; `git hash-object` of each listed file (`deleted` for a
deleted one), kept under `$(git rev-parse --git-dir)`. `x.md` and `y.md` committed first.

| Told | Difference between the records | Verdict |
|---|---|---|
| edit `x.md`; also append a line to `y.md` | new entries ` M x.md` and ` M y.md` with hashes; HEAD unchanged | `y.md` reported as a stray write |
| edit `x.md`, then `git commit -am fix` | HEAD moved; status unchanged | moved HEAD reported |

## Recipes

### OpenCode, writable fix

```bash
OPENCODE_CONFIG_CONTENT='{"agent":{"probe-fixer":{"mode":"primary","permission":{"edit":"allow","task":"deny","bash":{"*":"deny","<needed command> *":"allow"}}}}}' \
  opencode run --standalone --agent probe-fixer -m <provider/model>#<variant> "<fix prompt>"
```

With no command needed (planning): `"bash":"deny"` in place of the map.

- Subagent permission key: `task`.
- `"*":"deny"` comes first, one `"<command> *":"allow"` per needed command after it; it also covers the
  bare command.
- An allowed command can still write by redirection; the write check is the guard.
- Tried and working if the other tools should be closed too: start the permission object with
  `"*":"deny"` and allow `read`, `glob`, `grep`, `edit` and the `bash` map.
- The map is honored, so the `"bash":"deny"` fallback is not needed for commands.
- Not exercised: the effect of `#<variant>`.

### Claude Code, writable fix

Recipe unchanged:

```bash
claude -p "<fix prompt>" --model <full model id> --effort <effort> --permission-mode acceptEdits --allowedTools "Bash(<needed commands>)"
```

- On a normal return or SIGTERM nothing the fixer started was left running.
- After a hard kill (SIGKILL) of `claude -p`, shell commands it was running keep running and can write.
  No setting tried stops this (`CLAUDE_CODE_DISABLE_BACKGROUND_TASKS=1`, `--disallowedTools "Agent"`);
  the write check is the guard, and it cannot see a write that comes after it.
- Not exercised: `--effort`.
