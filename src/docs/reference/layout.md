---
id: layout
type: doc
---

# Authored sources and installed layout

Superspec has two trees: hand-authored sources under `src/`, and generated outputs under `openspec/schemas/superspec/` and the reserved `docs/` trees. Edit `src/` and rebuild; never edit generated files. Consumers receive only the copied schema folder. This repository's root README and historical `docs/superpowers/` and `docs/assets/` are hand-managed and not generated.

## Authored sources

Sources live under `src/`, with one unique `id` and `type` frontmatter pair per file:

- `src/workflow.yaml` owns the manifest: `name`, `version`, `description`, artifact ids, `generates`, `requires`, `description`, template names, instruction paths, and the top-level `apply` block. The apply receipt instruction and implementation command are separate units with distinct identities.
- `src/steps/<step>/` holds each step's `instruction.md` and `template.md` (brainstorm, proposal, design, specs, tasks, plan, apply, verify, finalize). Specs keep the template name `spec.md`.
- `src/{shared,review,verification,shipping}/` holds reusable units by type in `rules/`, `procedures/` and `references/`, plus `src/steps/apply/` helpers and `src/verification/` convergence. `src/entrypoints/` holds external stable entry points (instructions). `src/docs/` holds human docs in the five reserved trees.
- Templates, entry points and documentation are emitted as files; instructions are embedded in `schema.yaml`; inclusion-only fragments are omitted. Generated output strips frontmatter, ids, include directives and execution-link titles, and rebases relative links.

## Generated schema

`pnpm build` writes:

```text
openspec/schemas/superspec/
├── schema.yaml
├── templates/            # apply, brainstorm, design, finalize, plan, proposal, spec, tasks, verify
├── entrypoints/          # reviewer-selection, breakdown-review, head-review, ship-resume, apply-completed
├── rules/                # mode, outcomes, question-boundary, reviewer
├── procedures/           # planning, guard, round, fix, check, recovery, apply, convergence, shipping
└── references/           # checked-tree, records, planning-inputs, claude-code, opencode, failure, terms
```

The copied folder contains only runtime Markdown and the manifest; no human guide is installed there. Shared decisions are found in the rules: `rules/question-boundary.md` (question boundary), `rules/mode.md` (brainstorm review mode, with `references/mode-criteria.md`), `rules/reviewer.md` (reviewer order and cap), `rules/outcomes.md` (outcomes), `procedures/recovery.md` (stops and clears), `procedures/apply.md` (apply reviews for both executors), and `references/checked-tree.md` (the tree hash verify records and finalize's Gate compares). The rest of the review machinery is in `procedures/` (`planning`, `guard`, `round`, `fix`, `check`, `batch`, `catch-up`, `recheck`, `check-resume`) and host tool mappings and failure semantics are in `references/`. `entrypoints/` paths are stable across internal moves; cite them instead of step numbers.

No persistent discovery index is generated or required. Optional `repo-search` or ordinary search helps maintainers; check candidates against current sources because rankings can surface archived copies.

## Updates and rollback

Install and update the whole schema folder through `superspec-setup`; updates three-way merge files, preserve non-conflicting local edits and ask on clashes (see [installation](../guides/installation.md)). Moving an internal file changes its installed path, so coordinate direct-path consumers and cite stable entry points. To roll back, restore the previous schema commit and stamp; upgrades happen between tasks, not mid-task. The published docs are in `docs/{tutorials,guides,concepts,reference,contributing}/`; old pages are mapped in the migration record, and the fork differences are in the [fork guide](fork.md#reviews).
