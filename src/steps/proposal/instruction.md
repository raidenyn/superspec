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

Review: read the Review mode entry in `brainstorm.md` by the [review mode rule](../../review/rules/mode.md "required"). A missing or invalid entry is `per-artifact`. In `per-artifact` mode, review this artifact now by the [planning review](../../review/procedures/planning.md "conditional") with the Planning inputs; this step is not done until that review has ended. In `batch` mode, do not review it here: `plan` reviews it. If a required file cannot be loaded, stop and report it.
