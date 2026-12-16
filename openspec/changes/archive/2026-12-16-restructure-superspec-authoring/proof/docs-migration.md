# Documentation migration and redirects — Task 12

Record of how the existing human documentation moved into the authored
`src/docs/` trees, what replaces each old page, and what was removed. Task 12
staged these sources; Task 15 published them, and the 2026-12-16 owner
instruction removed all historical docs/assets/stubs so `docs/` contains only
current generated documentation. The generated schema is
`openspec/schemas/superspec/`.

## Authored docs sources

All published docs come from `src/docs/` under the five reserved trees
`docs/{tutorials,guides,concepts,reference,contributing}/`:

| Source | Published path | Covers |
|---|---|---|
| `src/docs/tutorials/first-change.md` | `docs/tutorials/first-change.md` | First change from setup through merged pull request |
| `src/docs/guides/installation.md` | `docs/guides/installation.md` | `superspec-setup`, requirements, stamp, update, migrate, verification |
| `src/docs/concepts/workflow.md` | `docs/concepts/workflow.md` | Six phases, both review modes, planning, apply, verify, finalize, stops, outcomes quotation |
| `src/docs/concepts/flow.md` | `docs/concepts/flow.md` | Migrated flowchart and phase summary |
| `src/docs/reference/layout.md` | `docs/reference/layout.md` | Authored `src/` domains versus generated schema layout, rule locations, stable entry points, optional search, update and rollback |
| `src/docs/reference/fork.md` | `docs/reference/fork.md` | Upstream attribution and differences: reviews, executors, verify/tree, rule files, hidden instructions, session checkout, ship flow and escape, templates, version 6 |
| `src/docs/contributing/authoring.md` | `docs/contributing/authoring.md` | Source format, composition, dependency matrix, budgets, gates, commands, optional `repo-search`, owner approval |

## Mapping, removals and replacements

The old pages and historical folders were outside the build-owned reserved doc
trees. At Task 15 and by the 2026-12-16 owner instruction they were removed
(no redirect stubs remain), and `docs/` now contains only the five generated
trees; the root `README.md` is outside `docs/`:

| Old page or file | Replacement | Current disposition |
|---|---|---|
| `docs/workflow.md` | `docs/concepts/workflow.md`, `docs/concepts/flow.md` | Removed 2026-12-16; replacement pages are current |
| `docs/workflow-details.md` | `docs/concepts/workflow.md`, `docs/reference/layout.md`, `docs/reference/fork.md`; per-step obligations stay in runtime owners | Removed 2026-12-16; old ten-step narrative is retired |
| `docs/workflow-mermaid.md` | `docs/concepts/flow.md` | Removed 2026-12-16; replacement flowchart is current |
| `docs/project-layout.md` | `docs/reference/layout.md` | Removed 2026-12-16; replacement layout reference is current |
| `openspec/schemas/superspec/README.md` | `docs/reference/fork.md` (purpose and fork) and `docs/reference/layout.md` (usage) | Removed from the generated schema by `pnpm build` |
| `openspec/schemas/superspec/INTEGRATION.md` | `docs/reference/fork.md` (rationale, touch points, borrowed logic) and emitted host references under `references/` | Removed from the generated schema by `pnpm build` |
| `README.md` | Staged draft `proof/README.md` | Moved from `proof/README.md` to root `README.md` and published, replacing stale setup, version, manual-copy and old-docs links |
| `docs/superpowers/plans/*`, `docs/superpowers/specs/*` (6 files) | None | Removed 2026-12-16 by owner override of D25; not preserved |
| `docs/assets/*` (9 images) | None | Removed 2026-12-16 by owner override of D25; not preserved |

The old schema `rules/` paths (`rules/review.md`, `rules/stop-check.md`,
`rules/question-boundary.md`, `rules/checked-tree.md`) are replaced by the
domain layout emitted from `src/`; the generated schema holds runtime Markdown
only and no human guide.

## Task 15 cutover status (2026-12-16)

The new root README links only the current replacement pages. The 2026-12-16
owner instruction removed the four obsolete pages (`docs/workflow.md`,
`docs/workflow-details.md`, `docs/workflow-mermaid.md`,
`docs/project-layout.md`), the six historical `docs/superpowers/` files and the
nine `docs/assets/` images; no redirect stubs remain, and `docs/` contains only
the current generated `docs/{tutorials,guides,concepts,reference,contributing}/`
trees, with the root `README.md` outside `docs/`. `proof/README.md` was moved to
root `README.md`; `pnpm build` also removed
`openspec/schemas/superspec/README.md`, `INTEGRATION.md` and the old `rules/`
files. D25's historical preservation was overridden. D19, D28, D29 and D30 are
implemented; D22 is recorded below.

## Pending owner wording and contradictions

- **D19 (owner approved 2026-12-16 — implemented):** README and the
  installation guide state OpenSpec CLI 2.3.0 or newer (**2.3.0 tested**,
  compatible with 2.3+) and Superpowers 7.0.2, and CI pins 2.3.0. The consumer
  `superspec-setup` 2.2.0 wording update is tracked in
  `raidenyn/agentic-development-skills` issue #195 and is not modified here. No
  runtime behavior changes.
- **D28 (owner approved 2026-12-16 — implemented):** the staged README and guide
  already direct installation to the published `superspec-setup` skill as the
  supported path instead of the stale "planned" statement or a manual copy
  fallback; no runtime or doc behavior change was needed.
- **D29 (owner approved 2026-12-16 — implemented):** the staged README and guide
  already state the `.superspec-source.yaml` install stamp is required, that an
  unstamped manual copy is unsupported, and that it must be migrated through the
  skill; no runtime or doc behavior change was needed.
- **D30 (owner approved 2026-12-16 — implemented):** README and the installation
  guide now state setup supports project scope (`--scope project`, recommended as
  self-contained and reproducible) or machine-wide skill installation (allowed),
  and the commit instruction says `openspec/` and any project-scoped skill
  folders. The consumer `superspec-setup` skill must stop requiring
  `--scope project`/stopping on machine-wide placement, tracked in
  `raidenyn/agentic-development-skills` issue #195 (not modified here). No fork
  runtime behavior changes.
- **D22 (pending owner approval):** the topic split and mapping above are the
  documentation side of the split; under the 2026-12-16 owner instruction the
  old pages are removed without redirect stubs rather than deferred.
- **A5 (owner approved 2026-12-16 — option 2 implemented):** the delivered tasks
  template closing handoff is a plain-text repository-root fallback naming
  `artifacts[id=apply].instruction` and `apply:` in
  `openspec/schemas/superspec/schema.yaml` (no clickable link to break when
  archived), and the OpenSpec `change.apply.completed` lifecycle action in
  `openspec/config.yaml` points to `entrypoints/apply-completed.md` as the primary
  handoff. Consumer `superspec-setup` must install the lifecycle block, tracked in
  issue #195; this does not change the old-page mapping above.

Historical `docs/superpowers/` and `docs/assets/` were removed by the 2026-12-16
owner instruction and are not preserved; `docs/` contains only current generated
documentation and the root `README.md` is outside `docs/`.
