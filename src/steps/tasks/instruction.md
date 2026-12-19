---
id: tasks-instruction
type: instruction
---

{{include:step-entry}}

Create the task list that breaks down the implementation work. Follow the template exactly: the apply phase parses `- [ ]` to track progress, and a task not using it is not tracked.

Guidelines:

- Group related tasks under `##` numbered headings.
- Each task is a checkbox: `- [ ] X.Y Task description`.
- Make each task small enough for one session, with an independently verifiable outcome, and order tasks by dependency. Respect the recorded constraints ([project guidance](../../shared/rules/project-guidance.md "conditional")).
- Read `specs/` for what to build and `design.md` for how.
- Keep the template's closing line, which is not a checkbox, at the end of `tasks.md`, including after adding tasks. Leave it as plain text (no clickable relative link): it carries the post-tick fallback to the receipt and apply command and stays readable from active and archived changes.

After writing `tasks.md`, reassess Design and decide Planning by the [work decisions rule](../../shared/rules/work-decisions.md "conditional"); when that raises a value over an artifact already reviewed, follow the [revision procedure](../../review/procedures/revision.md "conditional").

After writing, invoke the [planning review](../../review/procedures/planning.md "required") for step `tasks` and wait for its result before this step is done. The procedure owns the review mode, any Re-check at this step and any deferral. If a required file cannot be loaded, stop and report it.
