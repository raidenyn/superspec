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
| `docs/workflow.md` | `docs/concepts/workflow.md`, `docs/concepts/flow.md` | Redirect/replacement stub to the new workflow and flowchart pages |
| `docs/workflow-details.md` | `docs/concepts/workflow.md`, `docs/reference/layout.md`, `docs/reference/fork.md`; per-step obligations stay in runtime owners | Redirect/replacement stub; old ten-step narrative is retired |
| `docs/workflow-mermaid.md` | `docs/concepts/flow.md` | Redirect/replacement stub |
| `docs/project-layout.md` | `docs/reference/layout.md` | Redirect/replacement stub |
| `openspec/schemas/superspec/README.md` | `docs/reference/fork.md` (purpose and fork) and `docs/reference/layout.md` (usage) | Removed from the generated schema at cutover; live copy remains until Task 15. D4 owner approval pending |
| `openspec/schemas/superspec/INTEGRATION.md` | `docs/reference/fork.md` (rationale, touch points, borrowed logic) and emitted host references under `references/` | Removed from the generated schema at cutover; live copy remains until Task 15. D3/D4 pending |
| `README.md` | Staged draft `proof/README.md` | Published at Task 15, replacing stale "planned" setup, version, manual-copy and old-docs links |
| `docs/superpowers/plans/*`, `docs/superpowers/specs/*` (6 files) | None | Preserved in place, untouched and outside build ownership (D25) |
| `docs/assets/*` (9 images) | None | Preserved in place, untouched and outside build ownership (D25) |

The old schema `rules/` paths (`rules/review.md`, `rules/stop-check.md`,
`rules/question-boundary.md`, `rules/checked-tree.md`) are replaced by the
domain layout emitted from `src/`; the generated schema holds runtime Markdown
only and no human guide.

## Pending owner wording and contradictions

- **D19 (pending owner approval):** the live root README and setup skill name
  OpenSpec 2.2.0, while the baseline CLI is 2.3.0 and the planned Task 13 CI
  pin is 2.3.0. The installation guide and staged README state **2.3.0** as the
  CLI observed at baseline; the planned CI pin is not described as active, and
  the 2.2.0 claim is not repeated. Changing the `superspec-setup`
  skill or live README wording remains pending the owner's version-range
  choice. No runtime behavior changes.
- **D28 (pending owner approval):** the staged README and guide direct
  installation to the published `superspec-setup` skill instead of the stale
  "planned" statement; no runtime behavior changes.
- **D29 (pending owner approval):** the guide states the
  `.superspec-source.yaml` install stamp and that an unstamped manual copy
  must be migrated through the skill; no runtime behavior changes.
- **D30 (pending owner approval):** the guide states project-scope setup
  (`--scope project`) matching the setup skill's observed requirement; no
  runtime behavior changes.
- **D22 (pending owner approval):** topic split and redirect mapping above are
  the documentation side of the split; final replacement stubs are deferred to
  Task 15 after inbound-link verification.

Preserved historical files `docs/superpowers/` and `docs/assets/` were not
modified in this task; `git status` on them is clean.
