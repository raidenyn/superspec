---
id: apply-executor-choice
type: procedure
---

# Executor choice

**Executor** — use 2a when subagent support is available; 2b exists only as a fallback without it. When using 2a, follow the [2a procedure](executor-2a.md "conditional"); only when subagent support is unavailable and using 2b, follow the [2b procedure](executor-2b.md "conditional").

Override for 2a and 2b: when the executor finishes, do not run **superpowers:finishing-a-development-branch**; write the receipt (step 3).
