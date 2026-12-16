## Context

OpenSpec delivers individual instructions. [Brainstorm](brainstorm.md) compares composition alternatives.

## Goals / Non-Goals

Make ownership searchable and reading costs predictable. Keep orchestration and changes to external skills outside this repository.

## Decisions

### Sources

`src/workflow.yaml` defines dependencies and maps `src/steps/<step>/` instructions and templates, distinguishing the apply receipt from the implementation command. Put reusable units under `src/{review,verification,shipping,shared}/` by type.

| Type | Owns | Allowed execution dependencies |
|---|---|---|
| Instruction | Objective, steps, completion | Procedures, rules, references |
| Procedure | Steps, completion | Procedures, rules, references |
| Rule | Applicability, decision | Rules, references |
| Reference | Named supporting detail | References |
| Template | Output shape | None |

### Composition

`pnpm build` requires exactly `id` and `type` in source frontmatter. Enforce the table for includes and execution links before and after `{{include:id}}` expansion.

Title relative execution links `"required"` or `"conditional"`. Retain “Follow …” or “If …, follow …” when stripping metadata and titles. Rebase source links relative to emitted files, or repository root for CLI instructions.

Emit instructions inside `schema.yaml`, templates and reachable Markdown alongside. Additional roots `src/entrypoints/*.md` invoke domain rules at stable `entrypoints/` paths. Omit inclusion-only files.

Publish `src/docs/` to `docs/` using shared inclusions for exact rules. Separate tutorials, guides, concepts, reference and contributing material. Keep the root README short and hand-authored.

### Gates

Run fast `pnpm check` at pre-commit and agent turn verification; run `pnpm check:full` in required CI and final gates. The fast path covers type-checking, fast unit tests, output comparison, static copy checks and budgets; the full path adds all tests and OpenSpec CLI copy-only validation. Reject stale builds, invalid OpenSpec output, duplicate IDs, broken links and orphans. Report sources and excess; no suppressions.

- Reject identical Markdown prose paragraphs across authored rules and procedures after trimming and collapsing whitespace. Exclude generated copies and template syntax.
- Reject cycles across includes and both execution link types in memory. Exclude human navigation and workflow handoffs that start or resume another step, including template handoffs.
- Statically resolve runtime paths, anchors, host tool mapping/failure references and handoff destinations in a copy-only fixture. Check that same-version resume instructions after the last tick point to `schema.yaml`’s top-level `apply` even when CLI output omits it.
- Source and rendered bodies including human prose: ≤500 words, <500 lines. Measure manifest instructions individually.
- Instruction plus template: ≤800 words. After expansion each step, entry point or conditional target starts at hop zero with 1,500 words including template and transitive required bodies. Reject a third required edge (step → A → B → C). Conditional edges reset both limits. Count shared required files once per unit, inline copies every time. `pnpm stats` reports total reach.

### Child role markers

Review children and the writable post-cap fixer start with one exact role marker as their first non-whitespace line, owned by one reference; implementers and other child prompts stay unmarked.

## Risks / Trade-offs

Static matches miss paraphrases. Review each simplification’s before/after, rationale, consumers and evidence.

## Migration Plan

Inventory requirements and pinned consumers. Stage tooling, shared rules, planning, review, apply/verify, shipping and docs. Rehearse restoring matched revisions between tasks. Run the [one-time review, trial and cutover checks](proposal.md#what-changes).

## Open Questions

Which external operations need entry points? Derive them from consumer inventory.
