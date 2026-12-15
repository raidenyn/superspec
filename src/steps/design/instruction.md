---
id: design-instruction
type: instruction
---

{{include:step-entry}}

Create the design document explaining how to implement the change. Always write `design.md`; if there is no technical decision to explain, say why in it.

If brainstorming already produced `design.md`, review and refine it rather than starting from scratch. If it is empty or absent, create it from `brainstorm.md`.

Sections:

- **Context**: background, current state, constraints and stakeholders.
- **Goals / Non-Goals**: what this design achieves and explicitly excludes.
- **Decisions**: key technical choices with rationale and alternatives considered.
- **Risks / Trade-offs**: known limitations, each as [risk] → mitigation.
- **Migration Plan**: deployment and rollback steps, if any.
- **Open Questions**: outstanding decisions or unknowns.

Focus on architecture and approach, not line-by-line implementation.

Review: read the Review mode entry in `brainstorm.md` by the [review mode rule](../../review/rules/mode.md "required"). A missing or invalid entry is `per-artifact`. In `per-artifact` mode, review this artifact now by the [planning review](../../review/procedures/planning.md "conditional") with the Planning inputs; this step is not done until that review has ended. In `batch` mode, do not review it here: `plan` reviews it. If a required file cannot be loaded, stop and report it.
