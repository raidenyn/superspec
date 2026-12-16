# Documentation migration and redirects — Task 12

Record of how the existing human documentation moved into the authored
`src/docs/` trees, what replaces each current page when Task 15 publishes, and
what stays preserved. Task 12 stages these sources and does not edit the live
`docs/` files or the root `README.md`; the generated schema is
`openspec/schemas/superspec/` and is committed only at cutover.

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

## Mapping, redirects and replacements

Current pages are outside the build-owned reserved doc trees, so the build
never deletes or rewrites them. At Task 15, after verifying inbound links,
replace each with a short pointer (redirect stub) to its replacement, or remove
it where no inbound link remains:

| Current page or file | Replacement | Task 15 disposition |
|---|---|---|
| `docs/workflow.md` | `docs/concepts/workflow.md`, `docs/concepts/flow.md` | Replaced at Task 15 with a short redirect stub to the new workflow and flowchart pages |
| `docs/workflow-details.md` | `docs/concepts/workflow.md`, `docs/reference/layout.md`, `docs/reference/fork.md`; per-step obligations stay in runtime owners | Replaced at Task 15 with a short redirect stub; old ten-step narrative is retired |
| `docs/workflow-mermaid.md` | `docs/concepts/flow.md` | Replaced at Task 15 with a short redirect stub to the flowchart |
| `docs/project-layout.md` | `docs/reference/layout.md` | Replaced at Task 15 with a short redirect stub to the layout reference |
| `openspec/schemas/superspec/README.md` | `docs/reference/fork.md` (purpose and fork) and `docs/reference/layout.md` (usage) | Removed from the generated schema at Task 15 by `pnpm build`; live copy is gone. D4 owner approval pending |
| `openspec/schemas/superspec/INTEGRATION.md` | `docs/reference/fork.md` (rationale, touch points, borrowed logic) and emitted host references under `references/` | Removed from the generated schema at Task 15 by `pnpm build`; live copy is gone. D3/D4 pending |
| `README.md` | Staged draft `proof/README.md` | Moved from `proof/README.md` to `README.md` and published at Task 15, replacing stale "planned" setup, version, manual-copy and old-docs links |
| `docs/superpowers/plans/*`, `docs/superpowers/specs/*` (6 files) | None | Preserved in place, untouched and outside build ownership (D25) |
| `docs/assets/*` (9 images) | None | Preserved in place, untouched and outside build ownership (D25) |

The old schema `rules/` paths (`rules/review.md`, `rules/stop-check.md`,
`rules/question-boundary.md`, `rules/checked-tree.md`) are replaced by the
domain layout emitted from `src/`; the generated schema holds runtime Markdown
only and no human guide.

## Task 15 cutover status (2026-12-16)

Inbound links to the four obsolete pages were verified: the old root README and
the retired pages themselves were the only live repository links, historical
`docs/superpowers/` was left untouched, and the new root README links only the
published replacement pages. The four pages above were replaced with short
redirect stubs whose targets exist under the reserved generated `docs/` trees.
`proof/README.md` was moved to the root `README.md`; the generated schema and
reserved documentation trees were built with `pnpm build`, which removed
`openspec/schemas/superspec/README.md`, `INTEGRATION.md` and the old `rules/`
files. `docs/superpowers/` (6 files) and `docs/assets/` (9 images) remain
untouched and outside build ownership. D22 is implemented/published under the
approved change; D19, D28, D29 and D30 are implemented, and the D22 wording
disposition remains recorded below as owner-pending.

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
- **D22 (pending owner approval):** topic split and redirect mapping above are
  the documentation side of the split; final replacement stubs are deferred to
  Task 15 after inbound-link verification.
- **A5 (owner approved 2026-12-16 — option 2 implemented):** the delivered tasks
  template closing handoff is a plain-text repository-root fallback naming
  `artifacts[id=apply].instruction` and `apply:` in
  `openspec/schemas/superspec/schema.yaml` (no clickable link to break when
  archived), and the OpenSpec `change.apply.completed` lifecycle action in
  `openspec/config.yaml` points to `entrypoints/apply-completed.md` as the primary
  handoff. Consumer `superspec-setup` must install the lifecycle block, tracked in
  issue #195; this does not change the old-page mapping above.

Preserved historical files `docs/superpowers/` and `docs/assets/` were not
modified in this task; `git status` on them is clean.
