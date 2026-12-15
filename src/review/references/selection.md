---
id: selection
type: reference
---

# Reviewer selection

Read this reference for value and cell parsing and the host that starts the child. The reviewer rule (`reviewer.md`) owns the order and cap.

## The owner's value

A value is a cell only when it has all three parts. Otherwise it is a model id, alias or family name with an optional effort. A two-part value splits at its first `/` into instance and model id, routed as a cell at the session's effort by the same order below.

A Claude model id without `/` goes to Claude Code. Any other model id goes to OpenCode's provider lookup below when `opencode` is installed, else to the session host. A family or alias goes to its family's host the same way, as the alias it accepts (Claude Code: `opus`, `sonnet`, `haiku`, `fable`, so "Opus" is `--model opus`), else resolved to the newest model id of that family the host lists. An effort given is passed as is; without one the child runs at the session's effort where the host exposes it, else without an effort flag.

## Instance to host

The instance names the host whose CLI recipe starts the child, from either session host; first that applies:

- `claudeAgent`: Claude Code, `claude -p … --model <model id> --effort <effort>`.
- `opencode` with a model id with `/`: OpenCode, `-m <model id>#<effort>`.
- `opencode` with a model id without `/`: OpenCode, `-m opencode/<model id>#<effort>`.
- any other instance:
  - a provider `opencode models` lists: OpenCode, `-m <instance>/<model id>#<effort>`;
  - a Claude model id (`claude-…`, or `opus`, `sonnet`, `haiku`, `fable`): Claude Code, as `claudeAgent` with the instance dropped;
  - else the one OpenCode provider listing the model id: OpenCode, `-m <provider>/<model id>#<effort>`;
  - none or several: `cannot start`.

An `opencode` model id without `/` is a model of OpenCode's own provider. A cell whose host CLI is not installed or not allowed, or whose mapping starts no child, fails the round with `cannot start`; the cell still applies.

## OpenCode variants

The CLI accepts `#<variant>`, but its effect as effort cannot confirm; pass it and go on without asking. A model without the variant exits 1 with `Variant unavailable for <model>: <effort>`. Rerun at once on the same model without `#<effort>`; that rerun is not the round's retry. List it once per review as `Reviewer for <step>: <model> has no variant <effort>; ran without it`; later rounds and that review's retry start without `#<effort>`.

`opencode models` does not list variants. The mapping's dated trial and its cannot-confirm rows are in the [host mapping trial](mapping-trial.md "required").
