---
id: brainstorm-instruction
type: instruction
---

Use the Skill tool to invoke **superpowers:brainstorming**, overridden as follows:

- Write no design doc under `docs/superpowers/`; write the brainstorming output directly to this change's `brainstorm.md` using the template structure. Write no approach or design document anywhere else, `design.md` included: it is written by its own step.
- Follow the [feasibility procedure](feasibility.md "conditional"): discover, test material assumptions, then resolve choices. Propose alternatives only where a material trade-off exists.
- Decide what to ask by the [owner boundary](../../shared/rules/owner-boundary.md "conditional"); where it says to proceed, ask for no approval.
- Record one outcome by the [outcome rule](../../shared/rules/outcome.md "conditional"); go on only when it is `ready`.
- Decide Design by the [work decisions rule](../../shared/rules/work-decisions.md "conditional") and write the line under `## Work decisions`.

When the change's input is a record that `openspec/decision-policy.md` trusts as owner approval (for example a task file from an accepted feature RFC), it is the approval for the scope it settles: ask nothing it settles and do not wait for approval. Decide what it leaves open by the decision policy; only the cases where the policy says to ask reach the owner.

Review mode: once the approach is agreed, decide the review mode yourself, without asking the owner, and write the Review mode entry in this change's `brainstorm.md` by the [review mode rule](../../review/rules/mode.md "required"). If that file cannot be loaded, stop and report it.

When `brainstorm.md` is written, go on to the proposal artifact, not to superpowers:writing-plans.
