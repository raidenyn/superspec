---
id: design-instruction
type: instruction
---

{{include:step-entry}}

Create the design document explaining how to implement the change. Always write `design.md`; if there is no technical decision to explain, say why in it. Decide a pending `Design:` line by the [work decisions rule](../../shared/rules/work-decisions.md "conditional"), then write it: `inline` keeps the headings below, points to the decisions in `brainstorm.md` and names the applicable constraints, without repeating the approved design; `detailed` adds the missing contract, interaction or trade-off.

If brainstorming already produced `design.md`, review and refine it rather than starting from scratch. If it is empty or absent, create it from `brainstorm.md`.

Sections:

- **Context**: background, current state, constraints and stakeholders.
- **Goals / Non-Goals**: what this design achieves and explicitly excludes.
- **Decisions**: key technical choices with rationale and alternatives considered.
- **Risks / Trade-offs**: known limitations, each as [risk] → mitigation.
- **Migration Plan**: deployment and rollback steps, if any.
- **Open Questions**: outstanding decisions or unknowns.

Respect the constraints recorded in `brainstorm.md` by the [project guidance](../../shared/rules/project-guidance.md "conditional"). Focus on architecture and approach, not line-by-line implementation.

After writing, invoke the [planning review](../../review/procedures/planning.md "required") for step `design` and wait for its result before this step is done. The procedure owns the review mode, the review and any deferral. If a required file cannot be loaded, stop and report it.
