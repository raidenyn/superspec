---
id: opencode
type: reference
---

# OpenCode

The [selection mechanics](selection.md "conditional") say when a cell starts on this host and how a variant is retried. This reference gives the restriction, recipes, containment, model and effort mapping and needs.

## Restriction

A nested standalone child with `edit` and `bash` denied is a hard block; it keeps its read tool. The built-in `explore`, `general` and `plan` agents do not restrict writes: none, trusted for them.

## Recipes

Read-only round on a model and effort:

```bash
OPENCODE_CONFIG_CONTENT='{"agent":{"probe-reviewer":{"mode":"primary","permission":{"edit":"deny","bash":"deny"}}}}' opencode run --standalone --agent probe-reviewer -m <provider/model>#<variant> "<review prompt>"
```

`--standalone` is required: without it the shared service ignores the config.

Writable fix, with the commands the fix needs:

```bash
OPENCODE_CONFIG_CONTENT='{"agent":{"probe-fixer":{"mode":"primary","permission":{"*":"deny","read":"allow","glob":"allow","grep":"allow","edit":"allow","bash":{"*":"deny","<needed command> *":"allow"}}}}}' opencode run --standalone --agent probe-fixer -m <provider/model>#<variant> "<fix prompt>"
```

Give one `"<needed command> *":"allow"` entry per command; it also covers the bare command. For a planning fix, with no command, deny `bash` instead of the map. `"*":"deny"` comes first in `permission` and in `bash`: the last matching rule wins, it denies the subagent tool, and a map that only denies the subagent tool and narrows `bash` leaves the machine's other allowed tools open. No `git` command that changes the repository is allowed for the fixer.

Limits: an allowed command can still write by redirection (`echo ok > file`), and plugin-provided tools may stay listed despite the map. The stray-write check guards only what these write to the worktree's non-ignored files before the command returns. If a trial shows `--standalone` ignores command patterns, deny `bash` entirely, document it and have the author run the tests after the fix.

## Containment

`--standalone` is required: a session on the shared service outlives the CLI. A follow-up sent after the session goes idle (the stop-hook case of `raidenyn/agentic-development-skills#130`), or a CLI killed hard, lets it write to the worktree after the CLI is gone. A standalone session's private server ends with the CLI. On a normal return the CLI waits for its background jobs either way.

## Model and effort

The `provider/model` part is pinned. The CLI accepts `#<variant>`, but its effect as effort: cannot confirm, so pass it and go on without asking. The CLI checks the variant against the model's variants; a model without it exits 1 with `Variant unavailable` and the same model without `#` runs. The in-session subagent tool also takes `provider/model#variant` but cannot restrict.

## Needs

The running session allows bash to run `opencode`, and `claude` when a cell goes to Claude Code. A failed round shows by the reviewer command's exit status, judged by the [failed round mechanics](failure.md "required"). The writable fix's trial is in `openspec/changes/archive/2026-12-04-contain-opencode-writable-fix/writable-fix-trial.md`.
