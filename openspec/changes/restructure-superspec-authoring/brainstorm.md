## Design Summary

Agents miss instructions buried in long procedures. Conflicting defaults make outcomes unpredictable, and maintainers cannot reliably update every copy. Success means a writer can find one owner for a decision, change it once, and verify what agents receive.

## Alternatives Considered

- **References only:** easy to distribute, but even essential checks depend on agents following every link.
- **Inline everything:** complete instructions at entry, but large generated steps recreate the comprehension problem.
- **Hybrid:** inline short essentials and load detailed procedures when needed. This requires a build and dependency checks, confined to maintainers.

## Agreed Approach

Choose the hybrid. Group sources by domain so a reviewer can find related decisions together. Pair each step with its output template. Use `shared/` only for responsibilities without a natural domain. Repetition in generated output is acceptable; independently authored copies are not.

## Key Decisions

- Superspec owns workflow semantics. `agentic-development-skills` owns runtime automation. Consumers can copy the generated schema without installing authoring tools.
- Use minimal typed metadata and familiar Markdown rather than a conditional language. Keep policy, execution, output format and human rationale distinct.
- Enforce pass/fail word budgets. A conditional procedure starts a separate context budget; natural-language predicates cannot reliably establish mutually exclusive paths.
- Writers can use `repo-search` when available or ordinary search. Check candidates against current sources: rankings can surface archived copies. Stable IDs support composition without maintaining discovery indexes.
- External skills use stable Markdown entry points rather than internal filenames or step numbers. Upgrade between tasks; resuming an existing task across versions is neither required nor gated.
- Use Node.js 26, pnpm and TypeScript only for maintenance. Commit generated Markdown and the OpenSpec manifest. Keep the dependency graph in memory.
- Keep advisory targets in contributor guidance. Routine gates are static only. Reserve independent agent review and a monitored fresh-repository trial for this restructuring.
- Prefer incremental migration over either moving ambiguous prose intact or rewriting from scratch. Review each simplification individually. Agreement on architecture does not approve any behavioral change.

## Review mode

Mode: per-artifact
Source: criteria
- Scope (2 or fewer capabilities): fails — composition, validation and existing schema contracts.
- No breaking spec change: unsure — current requirements prescribe physical paths that will move.
- No migration: fails — switching the distributed schema needs a rollback plan.
- Small work (8 or fewer checkboxes): fails — tooling and domain migrations alone exceed eight tasks.
- No sensitive area: fails — migrating reviewer host restrictions touches permissions even though their behavior must be preserved.

## Decided without you

Mode: per-artifact (criteria).
- Cutover draft gate: open the cutover PR as a draft and keep it a draft; do not run `gh pr ready`, arm auto-merge or merge until the external `raidenyn/agentic-development-skills` bridge patch is released and merged (including the C17 option 1 child-role marker mapping tracked in issue #194). `authoring-check` is confirmed required on the integration branch by active ruleset `main` (id `29661843`, strict required checks).
- Owner waiver (2026-12-16): accept static tests and the scripted self-hosting rehearsal as evidence for the post-PR17/marker fresh-agent trial gap; #194/#195 bridge release remains a gate and task 4.3 stays unticked.

## Open Questions

Which existing statements conflict, and which legacy branches still have consumers? Resolve from the inventory and owner decisions before rewriting each affected domain.

Pending owner decision: a push retry or monitoring fix can change HEAD between review and recording. Preserve existing behavior; separately consider repeating review before attributing the result to that new head.
