---
id: tasks-instruction
type: instruction
---

{{include:step-entry}}

Create the task list that breaks down the implementation work. Follow the template exactly: the apply phase parses `- [ ]` to track progress, and a task not using it is not tracked.

Guidelines:

- Group related tasks under `##` numbered headings.
- Each task is a checkbox: `- [ ] X.Y Task description`.
- Make each task small enough for one session and order tasks by dependency.
- Read `specs/` for what to build and `design.md` for how.
- Keep the template's closing line, which is not a checkbox, at the end of `tasks.md`, including after adding tasks. It carries the post-tick route to the apply command and receipt.

Review: read the Review mode entry in `brainstorm.md` by the [review mode rule](../../review/rules/mode.md "required"). A missing or invalid entry is `per-artifact`. In `per-artifact` mode, review this artifact now by the [planning review](../../review/procedures/planning.md "required") with the Planning inputs; this step is not done until that review has ended. In `batch` mode with `Source: criteria`, first run the Re-check: if it keeps `batch`, do not review here and `plan` reviews it; if it switches, its catch-up review covers `tasks.md`. In `batch` mode with an owner source, do not review here: `plan` reviews it. If a required file cannot be loaded, stop and report it.
