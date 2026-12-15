---
id: apply-command
type: instruction
---

{{include:step-entry}}

Review guard: before implementing, run the [review guard](../../review/procedures/guard.md "required"); it runs only after the stop check and owns which interrupted, catch-up or batched review is due. If that file cannot be loaded, stop and report it.

You run this phase through openspec-apply-change. Its pauses for an unclear task, added scope or a blocker go to the decision policy. Do not end with its advice to review before archiving: step 4 says what comes next.

Before implementing, set up an isolated workspace and executor:

0. **Pre-flight and workspace**: follow the [pre-flight and workspace procedure](preflight.md "required"); it records `Session checkout` and `Session branch`, commits pending change files, checks the branch and creates the worktree.

2. **Executor** — on Claude Code, Cursor, or OpenCode, you should **always use 2a**. 2b exists only as a fallback for platforms without subagent support. When using 2a, follow the [2a procedure](executor-2a.md "conditional"); only when subagent support is unavailable and using 2b, follow the [2b procedure](executor-2b.md "conditional").

Override for 2a and 2b: when the executor finishes, do not run **superpowers:finishing-a-development-branch**; write the receipt (step 3).

3. **Receipt**: write the receipt by the [receipt procedure](receipt.md "conditional").

4. **Verification**: produce `verify.md` by the [verify instruction](../verify/instruction.md) (`openspec instructions verify --change <name>`, which runs **openspec-verify-change**); the DAG blocks `verify` until `apply.md` exists. React to its outcome by the [convergence procedure](../../verification/procedures/convergence.md "required").

If any skill is unavailable, fall back to manual implementation using the standard task-by-task loop from `tasks.md`; its whole-branch review follows the [apply reviews procedure](../../review/procedures/apply.md "conditional"). If a linked file cannot be loaded, stop and report it.
