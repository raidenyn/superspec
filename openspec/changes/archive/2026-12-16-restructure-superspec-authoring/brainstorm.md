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
- Owner override (2026-12-16): merge this Superspec authoring restructuring first and move the consumer bridge/C17 marker mapping to `raidenyn/agentic-development-skills` issues #194/#195 afterwards. Task 4.3 is complete; the draft gate and bridge-before-merge ordering are superseded for this Superspec PR. No C17-fixed claim is made for the consumer until #194 releases.
- Cutover draft gate (original record, superseded by the owner override above): open the cutover PR as a draft and keep it a draft; do not run `gh pr ready`, arm auto-merge or merge until the external `raidenyn/agentic-development-skills` bridge patch is released and merged (including the C17 option 1 child-role marker mapping tracked in issue #194). `authoring-check` is confirmed required on the integration branch by active ruleset `main` (id `29661843`, strict required checks).
- Owner waiver (2026-12-16): accept static tests and the scripted self-hosting rehearsal as evidence for the post-PR17/marker fresh-agent trial gap only, not D10 moved-head runtime (the scripted rehearsal never moves the PR head). Task 4.3 was later completed under the owner merge-first override above; #194/#195 consumer bridge release remains a follow-up.
- Owner instruction (2026-12-16): do not support historical docs; `docs/` contains only actual current information. Removed `docs/project-layout.md`, `docs/workflow.md`, `docs/workflow-details.md`, `docs/workflow-mermaid.md`, `docs/superpowers/` and `docs/assets/`; no redirect stubs remain; `docs/` contains only current generated docs trees and root `README.md` stays outside `docs/`. D25 historical preservation is overridden (not preserved; attribution kept).
- Owner decision A5 (2026-12-16, option 2): the OpenSpec `change.apply.completed` lifecycle action and trigger in `openspec/config.yaml` are the primary post-tick handoff to `entrypoints/apply-completed.md`; the tasks template keeps a plain-text repository-root fallback naming `artifacts[id=apply].instruction` and `apply:` in `openspec/schemas/superspec/schema.yaml`, readable active or archived. D32 is resolved; consumer `superspec-setup` must install the lifecycle block, tracked in issue #195 (external repo not modified).
- Owner decision D30 (2026-12-16): project scope and machine-wide setup approved. Setup supports project scope (`--scope project`, recommended as self-contained and reproducible) or machine-wide skill installation (allowed); README and installation guide state this and the commit instruction says `openspec/` and any project-scoped skill folders. Consumer `superspec-setup` must stop requiring `--scope project`/stopping on machine-wide placement, tracked in issue #195 (external repo not modified); no fork runtime behavior change. A5 was later approved 2026-12-16 as option 2.
- Owner decision D29 (2026-12-16): unstamped manual copy approved. README and installation guide already state `.superspec-source.yaml` is required, that a stamp-less manual copy is unsupported, and that it must use the skill's migrate flow; no runtime or doc behavior change is needed. A5 was later approved 2026-12-16 as option 2.
- Owner decision D28 (2026-12-16): setup availability approved. The published `superspec-setup` skill is the supported install/update path; README and installation guide already direct installation there with no stale "planned" statement or manual fallback, so no runtime or doc behavior change is needed. A5 was later approved 2026-12-16 as option 2.
- Owner decision D23 (2026-12-16): adopt all three hunks of the consumer-local edit globally in the fork (`src/shipping/procedures/monitor.md` and `monitor-fixes.md`): monitoring fixes only failed required checks, with a failed non-required check reported, not fixed (no fix commit); the Ready gate requires no conflict, no unaddressed write-access comment, every required base check reported for the PR head from rulesets and classic protection together; none required means no check gates and none is read; otherwise `gh pr checks <n> --required` (0 green, 8 pending, 1 failing), and a non-required check is not waited for. Conflict and unaddressed-comment behavior is unchanged. The consumer-local edit is fully retired; bridge issue #195 should remove/reconcile it and rebase/retest the bridge patch on the current `f6e6575…` consumer (the patch no longer applies there; external repo not modified).
- Owner decision D19 (2026-12-16): OpenSpec CLI 2.3.0 or newer (2.3.0 tested; compatible with 2.3+) and Superpowers 7.0.2; README and installation guide state this, and CI pins 2.3.0. Consumer `superspec-setup` 2.2.0 wording update is tracked in bridge issue #195 (not modified here).
- Owner decision D10 (2026-12-16; static tests only): the reviewed head is local HEAD after the head review's own fix/listing commits and before tests/push; for a cleared stop, `<reviewed>` is the commit carrying `check round: clean` and its listings (derived from that commit on resume, never current HEAD). A moved PR head needs no new head review only for automatic clean merges without conflict resolution or manual edits, with empty `git rev-list --first-parent --no-merges <reviewed>..<PR head>` and empty `git show --format= --remerge-diff <merge>` per first-parent merge, including a base merge or push-retry pull-merge bringing remote commits; conflict-resolution commits, monitoring code/comment/check fixes, other non-merge changes or unexpected head changes run a new head review after syncing the checkout to the PR head, with fresh rounds/outcome/model/head before recording `Head review:`.

## Open Questions

Which existing statements conflict, and which legacy branches still have consumers? Resolve from the inventory and owner decisions before rewriting each affected domain.

D10 is decided (2026-12-16): the reviewed head is local HEAD after own fix/listing commits and before tests/push; a moved PR head is recorded without a new review only for automatic clean merges without conflict resolution or manual edits (including base or push-retry pull-merges bringing remote commits), while conflict-resolution, monitoring-fix, non-merge or unexpected changes require a new head review synced to the PR head. D10 has static tests only; the scripted rehearsal never moves the head and the owner waiver covers only the PR17/marker gap.
