---
id: proposal-instruction
type: instruction
---

{{include:step-entry}}

Create the proposal document from the agreed design in `brainstorm.md`. Extract:

- **Why**: the motivation from the brainstorming discussion.
- **What Changes**: the changes agreed.
- **Capabilities**: new capabilities, each becoming `specs/<name>/spec.md` with a kebab-case name, and modified capabilities, checked against `openspec/specs/` for existing names.
- **Impact**: affected code, APIs, dependencies or systems.

The Capabilities section is the contract between proposal and specs: every capability listed here needs a spec file. This is a concise extraction, not a new exploration. Keep it to 1-2 pages and explain the why, not the how.

After writing, invoke the [planning review](../../review/procedures/planning.md "required") for step `proposal` and wait for its result before this step is done. The procedure owns the review mode, the review and any deferral. If a required file cannot be loaded, stop and report it.
