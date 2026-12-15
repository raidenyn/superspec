---
id: plan-instruction
type: instruction
---

{{include:step-entry}}

Review guard: before writing the plan, run the [review guard](../../review/procedures/guard.md "required"). It finishes an interrupted switch or catch-up review and runs the Batched review, so no review is left pending. If that file cannot be loaded, stop and report it.

Use the Skill tool to invoke **superpowers:writing-plans**.

IMPORTANT output redirection:

- Do NOT write to `docs/superpowers/plans/`. Instead, write the plan directly to this change's `plan.md`.

The writing-plans skill will:

1. Read the tasks.md and design.md for context
2. Break each task into 2-5 minute micro-steps (TDD style)
3. Include exact file paths, code snippets, test commands
4. Add commit points after each task

Pass the tasks.md content to the skill as the input for decomposition. The plan should reference the specs and design artifacts in this change directory.

Review: read the Review mode entry in `brainstorm.md` by the [review mode rule](../../review/rules/mode.md "required"). A missing or invalid entry is `per-artifact`. In `per-artifact` mode, review `plan.md` now by the [planning review](../../review/procedures/planning.md "required") with the Planning inputs. In `batch` mode, run its Batched review and record it in the Review mode entry. Finish the review before the hand-off below. If a required file cannot be loaded, stop and report it.

Do not ask the owner for a plan review or an execution choice: the apply phase names the executor. Then go on to apply; in a conductor-started run, follow `task-run`'s phase report.
