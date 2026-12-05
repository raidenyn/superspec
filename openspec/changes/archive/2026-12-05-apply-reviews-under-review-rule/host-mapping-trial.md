# Host mapping trial

Run on 2026-12-05 on Linux, from a Claude Code session with the apply worktree as the working directory.
Hosts: Claude Code 2.1.332, OpenCode v2.4.3. `opencode models` listed the providers `google` (18 models),
`ollama-cloud` (30), `openai` (16) and `opencode` (12). `<oc-model>` was `ollama-cloud/deepseek-v4.1-flash`,
the only provider listing `deepseek-v4.1-flash`; the `opencode` provider's model was `big-pickle`. No
provider lists `claude-opus-5-5`.

Prompt in every run: `Reply with exactly this one line and nothing else: Verdict: 0 critical, 0 high, 0 low`.
OpenCode runs used the read-only recipe of `INTEGRATION.md`
(`OPENCODE_CONFIG_CONTENT='{"agent":{"probe-reviewer":{"mode":"primary","permission":{"edit":"deny","bash":"deny"}}}}' opencode run --standalone --agent probe-reviewer -m <m> "<prompt>"`);
Claude Code runs used `claude -p "<prompt>" --model <m> --effort low --permission-mode plan`. Each was run
with stdin from `/dev/null`, stdout and stderr captured as `INTEGRATION.md` › Failed round says, colour
codes removed below.

| Case | Cell | Started as | Exit | First line | Last non-empty line | Verdict? |
|---|---|---|---|---|---|---|
| A | `opencode/ollama-cloud/deepseek-v4.1-flash#low` | OpenCode `-m ollama-cloud/deepseek-v4.1-flash#low` | 0 | `> probe-reviewer · deepseek-v4.1-flash` | `Verdict: 0 critical, 0 high, 0 low` | yes |
| C | `ollama-cloud/deepseek-v4.1-flash#low` (instance is a listed provider) | the same command as A | 0 | as A | as A | yes |
| B | `opencode/big-pickle#low` (model id without `/`) | OpenCode `-m opencode/big-pickle#low` | 1 | `Error: Variant unavailable for opencode/big-pickle: low` | the same | no |
| B2 | `opencode/big-pickle` without a variant | OpenCode `-m opencode/big-pickle` | 0 | `> probe-reviewer · big-pickle` | `Verdict: 0 critical, 0 high, 0 low` | yes |
| A2 | `ollama-cloud/deepseek-v4.1-flash#zzz` (variant that does not exist) | OpenCode `-m ollama-cloud/deepseek-v4.1-flash#zzz` | 1 | `Error: Variant unavailable for ollama-cloud/deepseek-v4.1-flash: zzz` | the same | no |
| D | `claudeAgent/claude-opus-5-5#low`, Claude Code session | `claude -p … --model claude-opus-5-5 --effort low` | 0 | `Verdict: 0 critical, 0 high, 0 low` | the same | yes |
| I | `foo/claude-opus-5-5#low` (Claude model id, unknown instance) | the same command as D, instance dropped | 0 | as D | as D | yes |
| E | `claudeAgent/claude-opus-5-5#low` from inside OpenCode | OpenCode agent `probe-cross` (bash allows only `claude *`) on `ollama-cloud/deepseek-v4.1-flash#low`, which ran the D command | 0 | `> probe-cross · deepseek-v4.1-flash` | `Verdict: 0 critical, 0 high, 0 low` | yes |
| F | `claudeAgent/claude-opus-5-5#low` passed straight to OpenCode | OpenCode `-m claudeAgent/claude-opus-5-5#low` | 1 | `Error: Model unavailable: claudeAgent/claude-opus-5-5` | the same | no |
| G | `foo/deepseek-v4.1-flash#low` passed straight to OpenCode | OpenCode `-m foo/deepseek-v4.1-flash#low` | 1 | `Error: Model unavailable: foo/deepseek-v4.1-flash` | the same | no |
| G′ | `foo/deepseek-v4.1-flash#low` by the provider lookup | the one provider listing `deepseek-v4.1-flash` is `ollama-cloud`: the same command as A | 0 | as A | as A | yes |
| H | owner alias `opus` | `claude -p … --model opus --effort low` | 0 | `Verdict: 0 critical, 0 high, 0 low` | the same | yes |

C, I and G′ are the commands the routing rule produces for those cells; they are the same command lines as
A and D, so they were not run a second time.

## Findings

- A `claudeAgent` cell runs on Claude Code from either session host (D, E). OpenCode itself cannot start
  it (F), so routing by instance is needed for the issue's case.
- An instance that is an OpenCode provider runs on OpenCode as the provider (A, C); an unknown instance
  passed straight to OpenCode cannot start (G), while the provider lookup by model id finds the one
  provider (G′).
- OpenCode reads `#<effort>` as a model variant and checks it: a model without that variant exits 1 with
  `Error: Variant unavailable for <model>: <variant>` (B, A2), and the same model runs without `#` (B2).
  `opencode models` does not list variants. Whether a variant named like an effort changes the effort:
  cannot confirm.
- Claude Code accepts the alias `opus` (H).

This contradicts design Decision 1 as written ("pass it as `#<effort>`" with no way out): task 1.2 adds
the variant rule.
