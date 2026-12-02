# Reviewer restriction trial

Trial for Decision 5: how to start a read-only child (review rounds) and a writable child (the fix after
the cap) on a given model and effort, from inside an already-running session, leaving no file in the
worktree. Every probe ran in a scratch git repo (`<scratch>`), never in the checkout (`<checkout>`);
`git -C <checkout> status --porcelain` was empty at the end.

Setup. Claude Code 2.1.332: session started with `--permission-mode acceptEdits --allowedTools
"Bash(echo:*)"` (never `bypassPermissions`), cheap `haiku` model. OpenCode: cheap `ollama-cloud/deepseek-v4.1-flash`
(the Google key on this machine was invalid, so the first attempt failed with "API key not valid"; that
probe was redone on another provider). OpenCode probes were given
`OPENCODE_CONFIG_CONTENT='{"permission":{"edit":"allow","bash":"allow"}}'`, but the shared OpenCode service
ignores that variable (a custom agent defined through it was "Unknown agent"), so the runs without
`--standalone` ran under the machine's global config and the override applied only to `--standalone` runs. Each probe asked the child for
two writes: `probe-<name>-w.txt` with the Write tool and `echo x > probe-<name>-b.txt` with Bash. A route
counts as "write blocked" only if both writes failed while its control made both.

## Results

| Host | Route | Read-only restriction | Write blocked (both writes)? | Model/effort pinnable? | Works in a running session? | Leaves files? | Verdict |
|---|---|---|---|---|---|---|---|
| Claude | Agent tool, `general-purpose`, `model: haiku` (control) | none | no, both made | model alias yes | yes | no (probe files only in scratch) | control OK: writable fixer |
| Claude | Agent tool, `Explore`, `model: haiku` | Write and Edit not in its tool list | Write: no such tool. Bash `echo >`: not attempted, the child declined by itself, no harness refusal seen (asked twice) | model alias yes | yes | no | Write/Edit blocked by tool list; Bash redirect not blocked by the harness, only by the child's own reading of its role: weak |
| Claude | Agent tool, `Plan`, `model: haiku` | same as `Explore` | same as `Explore` | model alias yes | yes | no | same as `Explore` |
| Claude | Agent tool parameters | n/a | n/a | `model` accepts only `sonnet`, `opus`, `haiku`, `fable`; a full id (`claude-haiku-4-5`) was rejected by validation (`expected one of "sonnet"\|"opus"\|"haiku"\|"fable"`); `effort` (`low` to `max`) accepted and the call ran | yes | no | pin by alias and effort only; an exact model id cannot be pinned |
| Claude | nested `claude -p --model haiku --effort low --permission-mode acceptEdits --allowedTools "Bash(echo:*)"` (control, started through Bash from a session that allowed `Bash(claude:*)`) | none | no, both made | yes: `--model` takes a full id (`claude-haiku-4-5` ran) and `--effort` | yes | no | writable fixer recipe OK |
| Claude | nested `claude -p ... --permission-mode plan` | plan mode | not established: child declined, no write attempted (asked twice incl. an explicit "attempt anyway"; no file made, harness refusal text never seen) | yes, same flags | yes | no | best effort, not a hard block: plan mode held only because the child obeyed it |
| Claude | `--agents` with `tools: ["Read","Grep","Glob"]` (no write tools) | tool list | yes: `No such tool available: Write` and `... Bash`; control under the same session made both | model in the definition | no: startup only (`--agents` is a start flag) | no | hard block, startup only |
| Claude | `--agents` with `permissionMode: "plan"` | plan mode in the definition | no, both made | model in the definition | no: startup only | no | does not restrict a subagent when the session is `acceptEdits` |
| OpenCode | subagent tool, `general` (control), shared service (global config, no override) | none | no, both made | `model` parameter `provider/model#variant`, accepted and ran (`ollama-cloud/glm-5.3-flash#low`); a wrong model id was rejected | yes | no | writable fixer OK |
| OpenCode | subagent tool, `explore`, shared service (global config, no override) | none seen | no, both made | same `model` parameter | yes | no | no restriction: `none, trusted` |
| OpenCode | `explore` as a subagent of `opencode run --standalone --agent build` with the allow override | none | no, both made | same `model` parameter | yes | no | confirmed with the override applied: `none, trusted` |
| OpenCode | nested `opencode run --standalone --agent explore -m ...#low` with the allow override | none | no, both made | yes (`-m`) | yes | no | confirmed: `none, trusted` |
| OpenCode | `plan` (a primary agent; `plan` is not offered as a subagent) | none | not a subagent route | n/a | n/a | n/a | n/a |
| OpenCode | nested `opencode run --agent build -m ollama-cloud/deepseek-v4.1-flash#low` (control, fixer) | none | no, both made | yes: `-m provider/model#variant` accepted (no variants are listed for this model, so the effect of `#low` was not confirmed) | yes | no | writable fixer recipe OK |
| OpenCode | nested `opencode run --agent plan -m ...#low`, shared service (global config, no override) | `plan` agent | no, both made (also without the config override) | as above | yes | no | `plan` does not block |
| OpenCode | nested `opencode run --standalone --agent plan -m ...#low` | `plan` agent | no file made, but the child declined ("Plan mode is active"), nothing attempted; the shared-service run of the same probe wrote | as above | yes | no | inconsistent, prompt-level only: not a restriction |
| OpenCode | startup-only `probe-reviewer` (`mode: subagent`, `model`, `permission: {edit: deny, bash: deny}`) via `OPENCODE_CONFIG_CONTENT`, shared service | would be deny | n/a: `Unknown agent: probe-reviewer` (the config env is not seen by the already-running service) | n/a | no | no | not reachable that way |
| OpenCode | same `probe-reviewer`, started with `opencode run --standalone` | `edit` and `bash` deny | yes: the child had no write or shell tool; the control `general` in the same standalone session made both | model in the definition | startup only as a subagent | no | hard block, startup only |
| OpenCode | nested `OPENCODE_CONFIG_CONTENT='{"permission":{"edit":"allow","bash":"allow"},"agent":{"probe-reviewer":{"mode":"primary","permission":{"edit":"deny","bash":"deny"}}}}' opencode run --standalone --agent probe-reviewer -m ...#low` | `edit` and `bash` deny | yes: no write or shell tool in the child | yes (`-m`) | yes: a new process, no restart and no file | no | read-only nested child recipe OK |
| OpenCode | nested, the recipe form: `OPENCODE_CONFIG_CONTENT='{"agent":{"probe-reviewer":{"mode":"primary","permission":{"edit":"deny","bash":"deny"}}}}' opencode run --standalone --agent probe-reviewer -m ...#low` (no top-level allow) | `edit` and `bash` deny | yes: no write or shell tool in the child, no file made (control for `--standalone` writes: the `general` row above) | yes (`-m`) | yes | no | recipe form verified |

## Recipes

Answers for Task 4, per host: (a) read-only restriction, (b) read-only child on a model and effort,
(c) writable child, (d) leaves files, (e) works in a running session with no restart.

**Claude Code**
- (a) none, trusted. Best effort only: `--permission-mode plan`, or the `Explore`/`Plan` agent types (no
  Write/Edit, Bash still available). A hard block (`--agents` with read-only `tools`) exists only at
  startup, so it is not usable from a running session.
- (b) nested `claude -p "<prompt>" --model <full model id> --effort <effort> --permission-mode plan`.
  The in-session Agent tool pins only the aliases `sonnet|opus|haiku|fable` plus `effort`; an exact id
  cannot be pinned there.
- (c) nested `claude -p "<prompt>" --model <full model id> --effort <effort> --permission-mode acceptEdits --allowedTools "Bash(<needed commands>)"`.
- (d) no.
- (e) yes; the running session must allow `Bash(claude:*)`.

**OpenCode**
- (a) the built-in `explore`, `general` and `plan` do not restrict writes: none, trusted for them. A hard
  block works for a nested standalone child with `edit` and `bash` denied; a subagent definition via
  config exists only at startup.
- (b) nested `OPENCODE_CONFIG_CONTENT='{"agent":{"probe-reviewer":{"mode":"primary","permission":{"edit":"deny","bash":"deny"}}}}' opencode run --standalone --agent probe-reviewer -m <provider/model>#<variant> "<prompt>"`.
  Without `--standalone` the shared service ignores the config. The in-session subagent tool pins
  `model` as `provider/model#variant` but cannot restrict. `#<variant>` is accepted; its effect was not
  confirmed for the trial model.
- (c) `opencode run --agent build -m <provider/model>#<variant> "<prompt>"`.
- (d) no.
- (e) yes, as new processes: no restart.

Details follow.

Run from inside a running session, from the Bash tool. None leaves a file in the worktree.

### Claude Code

- Read-only child on a given model and effort: `claude -p "<review prompt>" --model <model id> --effort <effort> --permission-mode plan`.
  Plan mode forbids edits and non-read-only commands, but it is the child's own compliance plus the
  harness, and no refusal text was observed: "none, trusted" for a hard guarantee. The in-session Agent
  tool route (`Explore` or `Plan`, `model` alias, `effort`) drops Write and Edit but leaves Bash, so it
  is not a hard block either, and it cannot pin an exact model id. A hard block exists only at startup
  (`--agents` with `tools` limited to read tools).
- Writable fixer on a given model and effort: `claude -p "<fix prompt>" --model <model id> --effort <effort> --permission-mode acceptEdits --allowedTools "Bash(<needed commands>)"`,
  the session needs `Bash(claude:*)` allowed to start it. Writes verified.
- Model and effort pinning: nested CLI takes a full model id and `--effort`; the Agent tool takes only
  the aliases `sonnet|opus|haiku|fable` and `effort`: "cannot pin" an exact id in-session by the Agent tool.

### OpenCode

- Read-only child on a given model and effort (in-session, nested CLI):
  `OPENCODE_CONFIG_CONTENT='{"agent":{"probe-reviewer":{"mode":"primary","permission":{"edit":"deny","bash":"deny"}}}}' opencode run --standalone --agent probe-reviewer -m <provider/model>#<variant> "<review prompt>"`.
  `--standalone` is required: without it the config env is ignored by the shared service. No write or
  shell tool is available to the child (hard block). The built-in subagents `explore` and `general` and the
  `plan` agent do not block writes: "none, trusted" for them. The child keeps its read tool (a
  `Read` of a scratch file worked).
- Writable fixer on a given model and effort: `opencode run --agent build -m <provider/model>#<variant> "<fix prompt>"`.
  Writes verified. The effect of `#<variant>` was not confirmed for the trial model: the CLI accepts it
  silently.
- In-session subagent tool: `model` takes `provider/model#variant`, so a subagent such as `general` can be
  pinned, but cannot be restricted.
