---
id: brainstorm-instruction
type: instruction
---

Use the Skill tool to invoke **superpowers:brainstorming**.

IMPORTANT output redirection:

- Write no design doc under `docs/superpowers/`. Instead, write the brainstorming design output directly to this change's `brainstorm.md`.
- If brainstorming produces a design document, also write it to this change's `design.md` (this will pre-fill the design artifact).

After brainstorming completes, summarize the agreed design in `brainstorm.md` using the template structure.

The brainstorming skill will:

1. Explore project context
2. Ask clarifying questions (one at a time)
3. Propose 2-3 approaches with trade-offs
4. Present design sections for approval
5. Output the validated design

When the change implements a task file from an accepted feature RFC, that task file is brainstorming's design approval: ask nothing it settles and do not wait for approval. Decide what it leaves open by the repository's decision policy, `openspec/decision-policy.md`; only the cases where the policy says to ask reach the owner, in the task thread.

Review mode: once the approach is agreed, decide the review mode yourself, without asking the owner, and write the Review mode entry in this change's `brainstorm.md` by the [review mode rule](../../review/rules/mode.md "required"). If that file cannot be loaded, stop and report it.

When `brainstorm.md` is written, go on to the proposal artifact, not to superpowers:writing-plans.
