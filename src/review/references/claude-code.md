---
id: claude-code
type: reference
---

# Claude Code

The [selection mechanics](selection.md "conditional") say when a cell starts on this host. This reference gives its restriction, recipes, containment, model and effort mapping and needs.

## Restriction

None, trusted. Plan mode (`--permission-mode plan`) and the `Explore` and `Plan` agent types forbid edits but are best effort: Bash is still available to those agent types, and a hard block (`--agents` with read-only `tools`) exists only at startup, so a running session cannot use it.

## Recipes

- Read-only round on a model and effort: `claude -p "<review prompt>" --model <full model id> --effort <effort> --permission-mode plan`.
- Writable fix: `claude -p "<fix prompt>" --model <full model id> --effort <effort> --permission-mode acceptEdits --allowedTools "Bash(<needed commands>)"`. No `git` command that changes the repository is allowed for the fixer.

## Containment

In a trial (the change `contain-opencode-writable-fix`), on a normal return or SIGTERM nothing the fixer started was left running. After a hard kill (SIGKILL) of `claude -p`, its shell commands keep running and can write; no setting tried stops this, and the stray-write check cannot see writes that land after it has run.

## Model and effort

The nested CLI takes a full model id and `--effort`; a `claudeAgent` cell drops the instance and maps its model id and effort to those flags, so `claudeAgent/claude-sonnet-5-5#low` becomes `--model claude-sonnet-5-5 --effort low`. The in-session Agent tool takes only the aliases `sonnet`, `opus`, `haiku` and `fable` plus `effort`, so it cannot pin an exact model id: use the nested CLI.

## Needs

The running session allows `Bash(claude:*)`, and bash to run `opencode` when a cell goes to OpenCode.

## Failed round

A failed round shows by the reviewer command's exit status, judged by the [failed round mechanics](failure.md "required"). A trial on 2026-12-03 on Linux with Claude Code 2.1.332 and OpenCode v2.4.3 found that an invalid model exited 1 with the error on stdout, no line starting `Error`, and diagnostics and warnings on stderr; a valid model exited 0 with the answer on stdout and warnings only. A provider error from a model that exists (quota, auth): exit status and stream cannot confirm.

## Trial evidence

`openspec/changes/archive/2026-12-02-review-artifacts-and-head/reviewer-restriction-trial.md`; `openspec/changes/archive/2026-12-04-contain-opencode-writable-fix/writable-fix-trial.md`; `openspec/changes/archive/2026-12-03-review-model-unavailable/reviewer-failure-trial.md`.
