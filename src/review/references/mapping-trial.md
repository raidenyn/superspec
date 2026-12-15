---
id: mapping-trial
type: reference
---

# Host mapping trial

The instance-to-host mapping was trialled on 2026-12-05 on Linux with Claude Code 2.1.332 and OpenCode v2.4.3 (the change `apply-reviews-under-review-rule`; `openspec/changes/archive/2026-12-05-apply-reviews-under-review-rule/host-mapping-trial.md`), each run asking only for the verdict line:

- `claudeAgent/<model id>#low` ran from a Claude Code session and from OpenCode by an agent whose bash allows only `claude *`; `opencode run -m claudeAgent/<model id>#low` exits 1 with `Model unavailable`.
- `opencode/ollama-cloud/<model>#low` ran. `opencode/big-pickle#low` exited 1 with `Variant unavailable for opencode/big-pickle: low` and ran without `#low`.
- `ollama-cloud/<model>#low` ran. `foo/claude-opus-5-5#low` ran as `--model claude-opus-5-5 --effort low`; `--model opus` ran, the other aliases cannot confirm.
- `foo/<model>#low` ran as `ollama-cloud/<model>#low`; passed to OpenCode as is, it exits 1 with `Model unavailable`. None or several providers: cannot confirm (not run).
