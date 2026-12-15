---
id: specs-instruction
type: instruction
---

{{include:step-entry}}

Create specification files that define what the system should do: one delta spec per capability in the proposal's Capabilities section.

- New capabilities: use the exact kebab-case name from the proposal, at `specs/<capability>/spec.md`.
- Modified capabilities: use the existing folder name from `openspec/specs/<capability>/`, at `specs/<capability>/spec.md`.

Use `## ADDED Requirements`, `## MODIFIED Requirements`, `## REMOVED Requirements` (with **Reason** and **Migration**) and `## RENAMED Requirements` (FROM:/TO:). Each requirement is `### Requirement: <name>` followed by its description and uses SHALL or MUST; each has at least one `#### Scenario:` in WHEN/THEN form. **CRITICAL**: a scenario uses exactly four hashtags (`####`); three hashtags or a bullet fails silently. Specs must be testable: each scenario is a potential test case.

Review: read the Review mode entry in `brainstorm.md` by the [review mode rule](../../review/rules/mode.md "required"). A missing or invalid entry is `per-artifact`. In `per-artifact` mode, review this artifact now by the [planning review](../../review/procedures/planning.md "conditional") with the Planning inputs; this step is not done until that review has ended. In `batch` mode, do not review it here: `plan` reviews it. If a required file cannot be loaded, stop and report it.
