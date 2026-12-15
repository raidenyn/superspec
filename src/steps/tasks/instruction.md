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

After writing, invoke the [planning review](../../review/procedures/planning.md "required") for step `tasks` and wait for its result before this step is done. The procedure owns the review mode, any Re-check at this step and any deferral. If a required file cannot be loaded, stop and report it.
