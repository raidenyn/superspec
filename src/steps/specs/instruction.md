---
id: specs-instruction
type: instruction
---

{{include:step-entry}}

Create specification files that define what the system should do: one delta spec per capability in the proposal's Capabilities section.

- New capabilities: use the exact kebab-case name from the proposal, at `specs/<capability>/spec.md`.
- Modified capabilities: use the existing folder name from `openspec/specs/<capability>/`, at `specs/<capability>/spec.md`.

Use `## ADDED Requirements`, `## MODIFIED Requirements` (the full updated requirement, not just the diff), `## REMOVED Requirements` (with **Reason** and **Migration**) and `## RENAMED Requirements` (FROM:/TO:). Each requirement is `### Requirement: <name>` followed by its description and uses SHALL or MUST (avoid should/may); each has at least one `#### Scenario:` in WHEN/THEN form. **CRITICAL**: a scenario uses exactly four hashtags (`####`); three hashtags or a bullet fails silently. Specs must be testable: each scenario is a potential test case.

After writing, invoke the [planning review](../../review/procedures/planning.md "required") for step `specs` and wait for its result before this step is done. The procedure owns the review mode, the review and any deferral. If a required file cannot be loaded, stop and report it.
