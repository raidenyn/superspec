---
id: apply-command
type: instruction
---

{{include:step-entry}}

Review guard: before implementing, run the [review guard](../../review/procedures/guard.md "required"); a missing file stops.

You run this phase through openspec-apply-change. Its pauses for an unclear task, added scope or a blocker go to the decision policy. Do not end with its advice to review before archiving: step 4 says what comes next. When the scope grows during implementation, stop the task and return to brainstorm for that decision before any affected edit, by the [project guidance](../../shared/rules/project-guidance.md "conditional").

Before implementing:

0. **Pre-flight and workspace**: follow the [pre-flight and workspace procedure](preflight.md "required"); it records the session fields, commits pending changes and sets up the worktree.

2. **Executor**: follow the [executor choice](executor-choice.md "conditional").

3. **Receipt**: write `apply.md` by the [receipt procedure](receipt.md "required").

4. **Verification**: produce `verify.md` by the [verify instruction](../verify/instruction.md), running **openspec-verify-change**; `verify` needs `apply.md` from the DAG. React by the [convergence procedure](../../verification/procedures/convergence.md "required").

If any skill is unavailable, fall back to manual implementation using the standard task-by-task loop from `tasks.md`; its whole-branch review follows the [apply reviews procedure](../../review/procedures/apply.md "conditional"). Stop and report a missing linked file.
